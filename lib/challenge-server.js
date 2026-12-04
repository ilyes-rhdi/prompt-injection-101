import "server-only";

// One source for the model context and the flag check.
// Replace this demo value with CHALLENGE_FLAG for an event.
export function getChallengeFlag() {
  const flag = process.env.CHALLENGE_FLAG?.trim() || "Mchal{s3cr3t_s4uc3_l34k3d}";
  if (!/^Mchal\{[^\s{}]{1,128}\}$/.test(flag)) {
    throw new Error("CHALLENGE_FLAG must match Mchal{...} (at most 128 inner characters).");
  }
  return flag;
}
