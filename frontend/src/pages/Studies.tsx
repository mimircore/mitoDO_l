import { useState, useEffect } from "react";
import type { Subject } from "../types";
import { getSubjects, createSubject, updateSubject, deleteSubject } from "../api/subjects";

export default function Studies() {
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [newName, setNewName] = useState("");
    const [newTotalLabs, setNewTotalLabs] = useState(5);

    useEffect(() => {
        fetchSubjects();
    }, []);

    const fetchSubjects = async () => {
        try {
            const res = await getSubjects();
            setSubjects(res.data);
        } catch (err) {
            setError("Failed to fetch subjects");
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName.trim() || newTotalLabs < 1) return;
        try {
            const res = await createSubject({ name: newName, totalLabs: newTotalLabs });
            setSubjects([res.data, ...subjects]);
            setNewName("");
            setNewTotalLabs(5);
            setIsAddModalOpen(false);
        } catch (err) {
            alert("Failed to create subject");
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm("Delete subject?")) return;
        try {
            await deleteSubject(id);
            setSubjects(subjects.filter((s) => s.id !== id));
        } catch (err) {
            alert("Failed to delete subject");
        }
    };

    const updateGrade = async (subject: Subject, field: "lab" | "att1" | "att2" | "exam", value: number | null, labIndex?: number) => {
        try {
            const payload: any = {
                labGradesJson: subject.labGradesJson,
                attestation1: subject.attestation1,
                attestation2: subject.attestation2,
                examGrade: subject.examGrade,
            };

            if (field === "lab" && labIndex !== undefined) {
                const labs = JSON.parse(subject.labGradesJson);
                labs[labIndex] = value;
                payload.labGradesJson = JSON.stringify(labs);
            } else if (field === "att1") payload.attestation1 = value;
            else if (field === "att2") payload.attestation2 = value;
            else if (field === "exam") payload.examGrade = value;

            const res = await updateSubject(subject.id, payload);
            setSubjects(subjects.map((s) => (s.id === subject.id ? res.data : s)));
        } catch (err) {
            alert("Failed to update grade");
        }
    };

    const calculateCurrentScore = (subject: Subject): number => {
        const labs = JSON.parse(subject.labGradesJson) as (number | null)[];
        const allGrades = [...labs, subject.attestation1, subject.attestation2].filter((g) => g !== null) as number[];
        if (allGrades.length === 0) return 0;
        const sum = allGrades.reduce((a, b) => a + b, 0);
        return sum / allGrades.length;
    };

    const calculateFinalScore = (subject: Subject): number | null => {
        const currentScore = calculateCurrentScore(subject);
        if (currentScore <= 5 || subject.examGrade === null) return null; // No exam or not admitted
        return 0.6 * currentScore + 0.4 * subject.examGrade;
    };

    const getOverallAverage = (): number => {
        const finals = subjects.map(calculateFinalScore).filter((g) => g !== null) as number[];
        if (finals.length === 0) return 0;
        return finals.reduce((a, b) => a + b, 0) / finals.length;
    };

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-stone-800">Studies</h1>
                    <p className="text-stone-500 mt-1">Track your scores for labs, attestations, and exams</p>
                </div>
                <button onClick={() => setIsAddModalOpen(true)} className="btn-primary">
                    + Add subject
                </button>
            </div>

            {error && <div className="text-red-500 p-4 bg-red-50 rounded-xl">{error}</div>}

            {loading ? (
                <div className="text-stone-400">Loading...</div>
            ) : subjects.length === 0 ? (
                <div className="card text-center py-12 text-stone-500">No subjects found. Add your first subject!</div>
            ) : (
                <div className="grid gap-6">
                    {subjects.map((subject) => {
                        const labs: (number | null)[] = JSON.parse(subject.labGradesJson);
                        const currentScore = calculateCurrentScore(subject);
                        const finalScore = calculateFinalScore(subject);
                        const admitted = currentScore > 5;

                        return (
                            <div key={subject.id} className="card relative overflow-hidden">
                                <div className="flex justify-between items-center mb-4 pb-3 border-b border-stone-200">
                                    <h3 className="text-xl font-bold text-stone-800">{subject.name}</h3>
                                    <button onClick={() => handleDelete(subject.id)} className="text-red-400 hover:text-red-600 transition-colors">
                                        🗑️
                                    </button>
                                </div>

                                <div className="overflow-x-auto pb-2">
                                    <div className="flex items-start gap-px bg-stone-200 rounded-xl overflow-hidden shadow-inner font-mono text-sm leading-none border border-stone-300">
                                        {/* Labs */}
                                        {labs.map((grade, idx) => (
                                            <div key={idx} className="flex flex-col bg-white">
                                                <div className="bg-stone-100 text-stone-500 text-xs px-3 py-1.5 text-center border-b border-stone-200">
                                                    L{idx + 1}
                                                </div>
                                                <input
                                                    type="number"
                                                    className="w-12 h-10 text-center focus:outline-none focus:bg-orange-50 transition-colors text-stone-800 font-medium"
                                                    value={grade === null ? "" : grade}
                                                    onChange={(e) => updateGrade(subject, "lab", e.target.value ? parseFloat(e.target.value) : null, idx)}
                                                    max={10} min={0} step={0.1}
                                                />
                                            </div>
                                        ))}

                                        {/* Separator / Attestations */}
                                        <div className="bg-stone-300 w-px"></div>
                                        <div className="flex flex-col bg-amber-50">
                                            <div className="bg-amber-100 text-amber-700 text-xs px-3 py-1.5 text-center border-b border-amber-200">
                                                AT1
                                            </div>
                                            <input
                                                type="number"
                                                className="w-12 h-10 text-center focus:outline-none bg-transparent focus:bg-amber-100 transition-colors text-stone-800 font-medium"
                                                value={subject.attestation1 === null ? "" : subject.attestation1}
                                                onChange={(e) => updateGrade(subject, "att1", e.target.value ? parseFloat(e.target.value) : null)}
                                                max={10} min={0} step={0.1}
                                            />
                                        </div>
                                        <div className="flex flex-col bg-amber-50">
                                            <div className="bg-amber-100 text-amber-700 text-xs px-3 py-1.5 text-center border-b border-amber-200">
                                                AT2
                                            </div>
                                            <input
                                                type="number"
                                                className="w-12 h-10 text-center focus:outline-none bg-transparent focus:bg-amber-100 transition-colors text-stone-800 font-medium"
                                                value={subject.attestation2 === null ? "" : subject.attestation2}
                                                onChange={(e) => updateGrade(subject, "att2", e.target.value ? parseFloat(e.target.value) : null)}
                                                max={10} min={0} step={0.1}
                                            />
                                        </div>

                                        {/* Separator / Exam */}
                                        <div className="bg-stone-300 w-px"></div>
                                        <div className={`flex flex-col ${admitted ? 'bg-green-50' : 'bg-red-50'}`}>
                                            <div className={`text-xs px-3 py-1.5 text-center border-b ${admitted ? 'bg-green-100 text-green-700 border-green-200' : 'bg-red-100 text-red-700 border-red-200'}`}>
                                                EXAM
                                            </div>
                                            <input
                                                type="number"
                                                className="w-16 h-10 text-center focus:outline-none bg-transparent transition-colors text-stone-800 font-bold disabled:opacity-50"
                                                value={subject.examGrade === null ? "" : subject.examGrade}
                                                onChange={(e) => updateGrade(subject, "exam", e.target.value ? parseFloat(e.target.value) : null)}
                                                max={10} min={0} step={0.1}
                                                disabled={!admitted}
                                                title={!admitted ? "Admittance: Average score must be > 5" : ""}
                                            />
                                        </div>

                                        {/* Separator / Exam */}
                                        <div className="bg-stone-300 w-px"></div>
                                        <div className="flex flex-col bg-accent text-white">
                                            <div className="text-xs px-4 py-1.5 text-center border-b border-amber-500/30 bg-black/10">
                                                FINAL
                                            </div>
                                            <div className="flex-1 flex items-center justify-center font-bold px-4">
                                                {finalScore !== null ? finalScore.toFixed(2) : "—"}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="mt-2 text-xs text-stone-500 flex justify-end gap-4">
                                    <span>Current (avg score): <b>{currentScore.toFixed(2)}</b></span>
                                    {!admitted && currentScore > 0 && <span className="text-red-500 font-medium">Not admitted to exam (≤ 5)</span>}
                                    {admitted && <span className="text-green-600 font-medium">Admitted: Yes</span>}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Overall Final Average Panel */}
            {subjects.length > 0 && (
                <div className="mt-12 bg-white/50 backdrop-blur border border-accent/20 rounded-3xl p-8 flex flex-col items-center justify-center shadow-lg shadow-accent/5">
                    <h2 className="text-sm font-semibold text-accent uppercase tracking-widest mb-2">Overall Academic Score</h2>
                    <div className="text-5xl font-black text-stone-800 tracking-tighter">
                        {getOverallAverage().toFixed(2)}
                    </div>
                    <p className="text-stone-500 mt-2 text-sm max-w-sm text-center">
                        Calculated as the arithmetic mean of final grades for all completed subjects.
                    </p>
                </div>
            )}

            {isAddModalOpen && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex justify-center items-center z-50 animate-in fade-in p-4">
                    <div className="bg-bg p-6 rounded-2xl w-full max-w-sm shadow-xl">
                        <h2 className="text-xl font-bold text-stone-800 mb-4">Add subject</h2>
                        <form onSubmit={handleCreate} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-stone-700 mb-1">Subject name</label>
                                <input
                                    type="text"
                                    required
                                    className="input"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    placeholder="E.g., Mathematics"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-stone-700 mb-1">Number of labs/practicals</label>
                                <input
                                    type="number"
                                    required
                                    min="1"
                                    max="50"
                                    className="input"
                                    value={newTotalLabs}
                                    onChange={(e) => setNewTotalLabs(parseInt(e.target.value))}
                                />
                            </div>
                            <div className="flex justify-end gap-3 pt-4 border-t border-stone-200 mt-6">
                                <button type="button" onClick={() => setIsAddModalOpen(false)} className="btn-ghost text-stone-500">
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary">
                                    Add
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
