import { randomInt } from "node:crypto";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";

export const REGISTRATION_CODE_TTL_MS = 10 * 60 * 1000;
export const REGISTRATION_CODE_RESEND_MS = 60 * 1000;
export const REGISTRATION_CODE_MAX_ATTEMPTS = 5;

let sesClient: SESv2Client | undefined;

function getSesClient(): SESv2Client {
  const region = process.env.AWS_REGION;
  if (!region) {
    throw new Error("AWS_REGION is not configured.");
  }

  if (!sesClient) {
    sesClient = new SESv2Client({ region });
  }

  return sesClient;
}

export function generateRegistrationCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export async function sendRegistrationCode(
  email: string,
  code: string
): Promise<void> {
  const sender = process.env.SES_FROM_EMAIL;
  if (!sender) {
    throw new Error("SES_FROM_EMAIL is not configured.");
  }

  await getSesClient().send(
    new SendEmailCommand({
      FromEmailAddress: sender,
      Destination: { ToAddresses: [email] },
      Content: {
        Simple: {
          Subject: {
            Data: "Verify your PeopleCore email",
            Charset: "UTF-8",
          },
          Body: {
            Text: {
              Data: `Your PeopleCore verification code is ${code}. It expires in 10 minutes. If you did not request this code, you can ignore this email.`,
              Charset: "UTF-8",
            },
          },
        },
      },
    })
  );
}
