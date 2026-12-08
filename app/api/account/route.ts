import {currentUser,destroySession} from "@/lib/auth";
import {badRequest,json,readJson,sameOriginOrReject} from "@/lib/api";
import {database} from "@/lib/db";
import {clearFailedAttempts,recordFailedAttempt,recentAttempts,verifyPassword} from "@/lib/security";
import {consumeRateLimit} from "@/lib/rate-limit";

export const runtime="nodejs";
export async function GET(){const user=await currentUser();return user?json({user}):badRequest("Sign in to view your account.",401);}
export async function PATCH(request:Request){const rejected=sameOriginOrReject(request);if(rejected)return rejected;const user=await currentUser();if(!user)return badRequest("Sign in to update your account.",401);const body=await readJson(request);const name=typeof body?.displayName==="string"?body.displayName.trim():"";if(name.length<2||name.length>50)return badRequest("Your display name must be between 2 and 50 characters.");await database.prepare("UPDATE users SET display_name=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(name,user.id);return json({saved:true});}
export async function DELETE(request:Request){
  const rejected=sameOriginOrReject(request);if(rejected)return rejected;
  if(!await consumeRateLimit(database,request,"account-delete-ip",10,15*60_000))return badRequest("Too many attempts. Please try again in 15 minutes.",429);
  const user=await currentUser();if(!user)return badRequest("Sign in to delete your account.",401);
  const key=`account-password:${user.id}`;
  if(await recentAttempts(key)>=5)return badRequest("Too many attempts. Please try again in 15 minutes.",429);
  const body=await readJson(request);
  const account=await database.prepare("SELECT password_hash FROM users WHERE id=?").get(user.id) as {password_hash:string};
  if(typeof body?.password!=="string"||!verifyPassword(body.password,account.password_hash)){
    if(!await recordFailedAttempt(key))return badRequest("Too many attempts. Please try again in 15 minutes.",429);
    return badRequest("The password you entered isn’t correct.",401);
  }
  await clearFailedAttempts(key);
  await database.prepare("DELETE FROM users WHERE id=? AND role='user'").run(user.id);
  await destroySession();
  return json({deleted:true});
}
