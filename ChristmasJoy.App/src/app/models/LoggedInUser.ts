export class LoggedInUser {
  public Email: string;
  public UserName: string;
  public IsAdmin: boolean;
  /** Takes part in Secret Santa (from the login token; refreshed on next sign-in). */
  public IsSecretSanta: boolean;
  public Id: number;
}
