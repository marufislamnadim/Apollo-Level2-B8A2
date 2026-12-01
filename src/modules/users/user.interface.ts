export interface IUser {
    name:string;
    email:string;
    password:string;
    role?:string;
}
export interface PutUser {
    name?:string;
    email?:string;
    password?:string;
    role?:string;
}