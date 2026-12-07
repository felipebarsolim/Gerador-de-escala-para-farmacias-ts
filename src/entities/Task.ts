export type TaskCategory =
    | "execução"
    | "financeiro"
    | "treinamento"
    | "técnica";
export type TaskUrgency = 1 | 2 | 3 | 4 | 5;

export interface ITask {
    category: TaskCategory;
    urgency: TaskUrgency;
    id: number;
    name: string;
    expectedDuration: string;
    requiredRole: string;
    isFinished: boolean;
    onGoing: boolean;
}

export class Task implements ITask {
    constructor(
        public id: number,
        public name: string,
        public expectedDuration: string,
        public requiredRole: string,
        public category: TaskCategory,
        public urgency: TaskUrgency,
        public isFinished = false,
        public onGoing = false,
    ) {}
}
