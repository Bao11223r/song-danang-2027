import {PLANS} from "./payos.mjs";

// Staging policy: use an authenticated Firebase ID token, not client-supplied seat counts.
// The caller must derive uid using verified Firebase token, and call this both before
// issuing a group checkout AND before granting paid group access. Existing beta access is unchanged.
const ROOT="https://firestore.googleapis.com/v1/projects/song-danang/databases/(default)/documents";
const RESOURCE="projects/song-danang/databases/(default)/documents";
const GROUP_CODE=/^[A-Z0-9]{6}$/;
async function firestore(path, token, request) {
  if (typeof token!=="string" || !token || token.length>10000) throw Error("group-auth");
  const response=await request(ROOT+path,{headers:{Authorization:"Bearer "+token},redirect:"error",signal:AbortSignal.timeout(10000)});
  if (!response.ok) throw Error("group-lookup-failed");
  return response.json();
}

export async function checkGroup({ uid, token, groupCode, ownerRequired=false },request=fetch) {
  if (typeof uid!=="string" || !uid || uid.length>128 || uid.includes("/") ||
      typeof groupCode!=="string" || !GROUP_CODE.test(groupCode)) throw Error("invalid-group");
  const groupPath="/groups/"+groupCode;
  const group=await firestore(groupPath+"?mask.fieldPaths=ownerUid",token,request);
  const owner=group?.fields?.ownerUid?.stringValue;
  if (typeof owner!=="string" || !owner) throw Error("invalid-group");
  if (ownerRequired && owner!==uid) throw Error("group-owner-required");
  // Ask for one more than the allowed headcount. Any pagination or malformed result
  // is rejected conservatively rather than treating a partial list as a valid group.
  const max=PLANS.group.maxMembers;
  const data=await firestore(groupPath+"/members?pageSize="+(max+1)+"&mask.fieldPaths=role",token,request);
  if (data?.nextPageToken || !Array.isArray(data?.documents) || data.documents.length>max) throw Error("group-size-limit");
  const prefix=RESOURCE+groupPath+"/members/";
  const ids=data.documents.map(d=>{
    if (typeof d?.name!=="string" || !d.name.startsWith(prefix)) throw Error("invalid-member");
    const member=d.name.slice(prefix.length);
    if (!member || member.includes("/")) throw Error("invalid-member");
    return member;
  });
  if (new Set(ids).size!==ids.length || !ids.includes(owner) || !ids.includes(uid)) throw Error("group-membership-required");
  return {groupCode,memberCount:ids.length,maxMembers:max};
}
