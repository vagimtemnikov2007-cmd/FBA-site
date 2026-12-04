import { accountRequest, getAuthClient } from "./accounts.js";

export function getMySubmissions(token, page, signal) {
    return accountRequest(`/submissions/mine?page=${page}`, { token, signal });
}

export async function submitAnimation({ name, author, mail, file }) {
    const { client } = await getAuthClient();
    const { data, error } = await client.auth.getSession();
    if (error) throw error;

    const token = data.session?.access_token;
    if (!token) {
        const failure = new Error("Sign in to submit an animation");
        failure.status = 401;
        throw failure;
    }

    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("author", author.trim());
    formData.append("mail", mail.trim());
    formData.append("file", file);

    return accountRequest("/submitAnimation", { method: "POST", token, data: formData });
}
