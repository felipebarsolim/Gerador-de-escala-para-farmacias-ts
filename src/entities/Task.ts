export type TaskCategory =
    | "execução"
    | "financeiro"
    | "treinamento"
    | "técnica";
export type TaskUrgency = 1 | 2 | 3 | 4 | 5;

export interface ITask {
    category: TaskCategory;
    urgency: TaskUrgency;
    id: string;
    name: string;
    expectedDuration: number;
    requiredRole: string;
    isFinished: boolean;
    onGoing: boolean;
}

export class Task implements ITask {
    constructor(
        public id: string,
        public name: string,
        public category: TaskCategory,
        public urgency: TaskUrgency,
        public expectedDuration: number,
        public requiredRole: string,
        public isFinished = false,
        public onGoing = false,
    ) {}
}
