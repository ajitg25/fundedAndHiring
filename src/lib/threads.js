// The two ways to sort Reddit threads.
export const byVotes = (a, b) => b.up - a.up || Date.parse(b.at) - Date.parse(a.at);
export const byTime = (a, b) => Date.parse(b.at) - Date.parse(a.at) || b.up - a.up;
