import type { Task } from "../types";
import { updateTask } from "../api/tasks";
import { ChevronDown, ChevronUp } from "lucide-react";

export const getSubtaskInfo = (description: string | undefined) => {
    if (!description) return { total: 0, completed: 0, ratio: 0 };
    const matches = description.match(/- \[( |x|X)\]/g);
    if (!matches) return { total: 0, completed: 0, ratio: 0 };
    const total = matches.length;
    const completed = matches.filter(m => m.includes('x') || m.includes('X')).length;
    return { total, completed, ratio: total > 0 ? completed / total : 0 };
};

export const getTaskColorStyle = (task: Task) => {
    if (task.status === "Completed") return {}; // No special color for completed tasks
    
    const info = getSubtaskInfo(task.description);
    
    // Base colors for a dark theme (slightly elevated from pure black)
    let r = 40;
    let g = 40;
    let b = 40;
    let isColored = false;

    // 1. Urgency (Redness)
    if (task.deadline) {
        const now = new Date().getTime();
        const deadline = new Date(task.deadline).getTime();
        if (now > deadline) {
            r = 120; // Max red for overdue
            isColored = true;
        } else {
            const msLeft = deadline - now;
            const threeDays = 3 * 24 * 60 * 60 * 1000;
            if (msLeft < threeDays) {
                const urgency = 1 - (msLeft / threeDays);
                r = 40 + Math.floor(urgency * 80); // Interpolate up to 120
                isColored = true;
            }
        }
    }

    // 2. Completion (Greenness)
    if (info.total > 0) {
        g = 40 + Math.floor(info.ratio * 80); // Interpolate up to 120
        isColored = true;
    }

    if (!isColored) return {};
    
    // We use a CSS variable for background or just a direct rgba string
    return { backgroundColor: `rgba(${r}, ${g}, ${b}, 0.4)` };
};

export const SubtaskList = ({ task, isExpanded, onUpdate }: { task: Task, isExpanded: boolean, onUpdate: () => void }) => {
    if (!task.description) return null;

    const toggleSubtask = async (index: number) => {
        let currentIndex = 0;
        const newDesc = task.description!.replace(/- \[( |x|X)\]/g, (match) => {
            if (currentIndex === index) {
                currentIndex++;
                return (match.includes('x') || match.includes('X')) ? '- [ ]' : '- [x]';
            }
            currentIndex++;
            return match;
        });
        
        let updatePayload: Partial<Task> = { description: newDesc };

        // Check if all subtasks are now completed
        const newInfo = getSubtaskInfo(newDesc);
        if (newInfo.total > 0 && newInfo.completed === newInfo.total && task.status !== "Completed") {
            updatePayload.status = "Completed";
            updatePayload.completedAt = new Date().toISOString();
        } else if (newInfo.total > 0 && newInfo.completed < newInfo.total && task.status === "Completed") {
            updatePayload.status = "Pending";
            updatePayload.completedAt = null as any; // clear completion time
        }
        
        await updateTask(task.id, updatePayload);
        onUpdate();
    };

    const lines = task.description.split('\n');
    let subtaskIndex = 0;
    const hasSubtasks = lines.some(l => l.match(/^\s*- \[( |x|X)\]/));

    if (!hasSubtasks) {
        return <p className="text-sm text-secondary mt-0.5 whitespace-pre-wrap line-clamp-3">{task.description}</p>;
    }

    const info = getSubtaskInfo(task.description);

    return (
        <div className="mt-2" onClick={e => e.stopPropagation()}>
            <div 
                className="flex items-center gap-1.5 text-xs font-medium text-indigo-400 w-fit mb-1.5 bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-500/20"
            >
                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                <span>{info.completed}/{info.total} subtasks</span>
            </div>

            {isExpanded && (
                <div className="space-y-1.5 pl-1">
                    {lines.map((line, i) => {
                        const match = line.match(/^(\s*- \[( |x|X)\]\s*)(.*)/);
                        if (match) {
                            const isChecked = match[2] !== ' ';
                            const text = match[3];
                            const currentIdx = subtaskIndex++;
                            return (
                                <label key={i} className="flex items-start gap-2.5 cursor-pointer group">
                                    <input 
                                        type="checkbox" 
                                        checked={isChecked} 
                                        onChange={() => toggleSubtask(currentIdx)}
                                        className="mt-0.5 w-3.5 h-3.5 cursor-pointer rounded border-border accent-accent"
                                    />
                                    <span className={`text-sm leading-tight transition-colors ${isChecked ? 'line-through text-muted' : 'text-secondary group-hover:text-primary'}`}>
                                        {text}
                                    </span>
                                </label>
                            );
                        }
                        
                        if (line.trim() === '') return null;
                        return <p key={i} className="text-sm text-secondary truncate mb-1">{line}</p>;
                    })}
                </div>
            )}
        </div>
    );
};
