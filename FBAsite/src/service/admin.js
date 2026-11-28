import { accountRequest, getAuthClient } from "./accounts.js";

async function adminRequest(path, data, { optional = false } = {}) {
    const { client } = await getAuthClient();
    const { data: sessionData, error } = await client.auth.getSession();
    if (error) throw error;
    const token = sessionData.session?.access_token;
    if (!token) {
        if (optional) return { admin: false };
        throw new Error("Sign in to continue");
    }
    return accountRequest(`/admin${path}`, { method: "POST", token, data });
}

export async function registerAdmin(adminKey) {
    if (!adminKey?.trim()) throw new Error("Admin key is required");
    const result = await adminRequest("/register", { adminKey: adminKey.trim() });
    const { client } = await getAuthClient();
    await client.auth.refreshSession();
    return result;
}

export async function checkAdmin() {
    const result = await adminRequest("/check", undefined, { optional: true });
    return result.admin;
}

export function addAdminAnimation({ name, author, mail, file }) {
    const data = new FormData();
    data.append("name", name.trim());
    data.append("author", author.trim());
    data.append("mail", mail.trim());
    data.append("file", file);
    return adminRequest("/animations", data);
}

export async function getSubmissions() {
    const result = await adminRequest("/submissions");
    return result.submissions;
}

export function approveSubmission(id) {
    return adminRequest(`/submissions/${encodeURIComponent(id)}/approve`);
}

export function rejectSubmission(id) {
    return adminRequest(`/submissions/${encodeURIComponent(id)}/reject`);
}
