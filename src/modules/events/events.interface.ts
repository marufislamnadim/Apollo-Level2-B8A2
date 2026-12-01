export interface InputPayload {
    title:string;
    description:string;
    category:string;
    date:string;
    location:string;
    total_seats:number;
    price:number;
}
export interface UpdatePayload {
    title?:string;
    description?:string;
    category?:string;
    date?:string;
    location?:string;
    total_seats?:number;
    price?:number;
}


export type UpdateEventData = UpdatePayload & {
  available_seats?: number;
};