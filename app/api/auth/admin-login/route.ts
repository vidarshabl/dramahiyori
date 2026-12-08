import { badRequest, json, readJson, sameOriginOrReject } from "@/lib/api";
import { createSession } from "@/lib/auth";
import { database, getUserByEmail } from "@/lib/db";
import { clearFailedAttempts, recentAttempts, recordFailedAttempt, verifyPassword } from "@/lib/security";
import { consumeRateLimit } from "@/lib/rate-limit";

export const runtime="nodejs";
export async function POST(request:Request) {
  const rejected=sameOriginOrReject(request); if(rejected)return rejected;
  if(!await consumeRateLimit(database,request,"admin-login-ip",10,15*60_000))return badRequest("Too many sign-in attempts. Please try again in 15 minutes.",429);
  const body=await readJson(request); const email=typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password=typeof body?.password === "string" ? body.password : "";
  if(!email || !password || email.length>254) return badRequest("Enter your administrator email and password.");
  const key=`admin:${email}`;
  if(await recentAttempts(key)>=5) return badRequest("Too many sign-in attempts. Please try again in 15 minutes.",429);
  let user;
  try {
    user=await getUserByEmail(email);
  } catch(error) {
    throw error;
  }
  const encodedHash=typeof user?.password_hash==="string"?user.password_hash:"";
  const passwordMatches=user?verifyPassword(password,encodedHash):false;
  if(!user || user.role!=="admin" || user.status!=="active" || !passwordMatches) {
    if(!await recordFailedAttempt(key))return badRequest("Too many sign-in attempts. Please try again in 15 minutes.",429);
    return badRequest("Email or password isn't correct.",401);
  }
  await clearFailedAttempts(key);
  await createSession(user.id);
  await database.prepare("INSERT INTO audit_logs(actor_user_id,action,entity_type,entity_id) VALUES(?,?,?,?)").run(user.id,"admin.login","session",user.id);
  return json({user:{id:user.id,email:user.email,display_name:user.display_name,role:user.role}});
}
