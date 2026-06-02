import type { Task } from "../types";

export const generateICS = (tasks: Task[]): string => {
    let ics = "BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//MitoDO//EN\n";

    tasks.forEach(task => {
        if (!task.deadline) return; // Пропускаем задачи без дедлайна

        const end = new Date(task.deadline);
        // Если у задачи нет начальной даты, ставим старт за 1 час до дедлайна
        const start = task.startDate ? new Date(task.startDate) : new Date(end.getTime() - 60 * 60 * 1000);
        
        // Формат даты для .ics: YYYYMMDDThhmmssZ
        const formatICSDate = (date: Date) => {
            return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
        };

        ics += "BEGIN:VEVENT\n";
        ics += `UID:${task.id}-${Date.now()}@mitodo\n`;
        ics += `DTSTAMP:${formatICSDate(new Date())}\n`;
        ics += `DTSTART:${formatICSDate(start)}\n`;
        ics += `DTEND:${formatICSDate(end)}\n`;
        ics += `SUMMARY:${task.title}\n`;
        
        if (task.description) {
            // Экранируем переносы строк для ics формата
            const escapedDesc = task.description.replace(/\n/g, '\\n');
            ics += `DESCRIPTION:${escapedDesc}\n`;
        }
        
        ics += "END:VEVENT\n";
    });

    ics += "END:VCALENDAR";
    return ics;
};

export const downloadCalendarExport = (tasks: Task[], filename = "mitodo_tasks.ics") => {
    const tasksWithDeadlines = tasks.filter(t => t.deadline);
    
    if (tasksWithDeadlines.length === 0) {
        return false; // Нет задач для экспорта
    }

    const icsContent = generateICS(tasksWithDeadlines);
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    return true;
};
