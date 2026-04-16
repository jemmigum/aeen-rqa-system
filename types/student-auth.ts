export type StudentAuthProfile = {
  studentId: string;
  fullName: string;
  phone: string;
  email: string;
  className: string;
  program: string;
  memberStatus: string;
  billingStatus: string;
  accessTier: string;
};

export type StudentLoginPayload = {
  username: string;
  password: string;
};

export type StudentSessionRecord = {
  id: string;
  token: string;
  tenantId: string;
  studentId: string;
  fullName: string;
  role: "student";
  createdAt: string;
  expiresAt: string;
};

export type StudentLoginResult =
  | {
      ok: true;
      profile: StudentAuthProfile;
    }
  | {
      ok: false;
      message: string;
    };

export type StudentSessionLookupResult =
  | {
      ok: true;
      session: StudentSessionRecord;
      profile: StudentAuthProfile;
    }
  | {
      ok: false;
      message: string;
    };