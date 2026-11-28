export class User {
    id: number;
    email: string;
    userName: string;
    isAdmin: boolean;
    /** takes part in the Secret Santa draw */
    isSecretSanta?: boolean;
    /** someone already drew this user (read-only, from the server) */
    isPicked?: boolean;
    hashedPassword?: string
    age: number;
    secretSantaForId? : number;
    secretSantaFor: string;
}
