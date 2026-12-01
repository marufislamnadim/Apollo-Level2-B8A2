export interface signupPayload {
    name:string;
    email:string;
    password:string;
    role?:string;
}
export interface loginPayload {
    email:string;
    password:string;
}