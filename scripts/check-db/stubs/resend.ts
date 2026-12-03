export const outbox: { to: string[]; subject: string; text: string }[] = [];
export const mail = { fail: false };

export class Resend {
  emails = {
    send: async (payload: { to: string[]; subject: string; text: string }) => {
      if (mail.fail) return { data: null, error: { message: "You can only send to owner@example.com" } };
      outbox.push(payload);
      return { data: { id: "stub" }, error: null };
    },
  };
}
