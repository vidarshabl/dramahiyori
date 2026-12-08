import {createSession,currentUser} from "@/lib/auth";
import {badRequest,json,readJson,sameOriginOrReject} from "@/lib/api";
import {database} from "@/lib/db";
import {clearFailedAttempts,hashPassword,recordFailedAttempt,recentAttempts,verifyPassword} from "@/lib/security";
import {consumeRateLimit} from "@/lib/rate-limit";

export const runtime="nodejs";
export async function POST(request:Request){
  const rejected=sameOriginOrReject(request);if(rejected)return rejected;
  if(!await consumeRateLimit(database,request,"account-password-ip",10,15*60_000))return badRequest("Too many attempts. Please try again in 15 minutes.",429);
  const user=await currentUser();if(!user)return badRequest("Sign in to change your password.",401);
  const key=`account-password:${user.id}`;
  if(await recentAttempts(key)>=5)return badRequest("Too many attempts. Please try again in 15 minutes.",429);
  const body=await readJson(request);const password=typeof body?.password==="string"?body.password:"";
  if(password.length<12||password.length>128)return badRequest("Choose a password between 12 and 128 characters.");
  if(body?.confirmPassword!==password)return badRequest("Those passwords don’t match.");
  const row=await database.prepare("SELECT password_hash FROM users WHERE id=?").get(user.id) as {password_hash:string};
  if(typeof body?.currentPassword!=="string"||!verifyPassword(body.currentPassword,row.password_hash)){
    if(!await recordFailedAttempt(key))return badRequest("Too many attempts. Please try again in 15 minutes.",429);
    return badRequest("Your current password isn’t correct.",401);
  }
  await clearFailedAttempts(key);
  await database.prepare("UPDATE users SET password_hash=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(hashPassword(password),user.id);
  await database.prepare("DELETE FROM sessions WHERE user_id=?").run(user.id);
  await createSession(user.id);
  return json({changed:true});
}
