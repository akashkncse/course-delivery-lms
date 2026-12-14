export interface Creator {
  userId: string;
  username: string;
  email: string;
  emailIsVerified: boolean;
  passwordHash: string;
  createdAt: Date;
}

export type NewCreator = Pick<Creator, "username" | "email" | "passwordHash">;

export type CreatorUpdate = Partial<NewCreator & Pick<Creator, "emailIsVerified">>;
