export function readNewPassword(form) {
    const password = form.get("password");
    if (Array.from(password).length < 8 || new TextEncoder().encode(password).length > 72) {
        throw new Error("Use at least 8 characters and at most 72 bytes.");
    }
    return password;
}
