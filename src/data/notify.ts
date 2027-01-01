// Tells the owner that a contribution is waiting. Uses the mail settings the first site had; without them it does nothing.
import "server-only";
import nodemailer from "nodemailer";
export async function notify(species: string, from: string, site: string) {
  const user = process.env.GMAIL_USER, pass = process.env.GMAIL_APP_PASSWORD, to = process.env.ADMIN_NOTIFY_EMAIL ?? user; if (!user || !pass || !to) return;
  await nodemailer.createTransport({ service: "gmail", auth: { user, pass } }).sendMail({ from: { name: "Mycoprot", address: user }, to, subject: `New contribution: ${species}`.replace(/\s+/g, " "), text: `${from} sent data on ${species}.\n\nReview it: ${site}/admin` });
}
