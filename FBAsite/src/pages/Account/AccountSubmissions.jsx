import { useEffect, useState } from "react";
import { getMySubmissions } from "../../service/submissions.js";

const statusLabels = {
    pending: "Awaiting review",
    approved: "Approved",
    rejected: "Rejected",
};

function formatDate(value) {
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString() : "";
}

export default function AccountSubmissions({ token }) {
    const [page, setPage] = useState(1);
    const [retry, setRetry] = useState(0);
    const [result, setResult] = useState(null);

    useEffect(() => {
        const controller = new AbortController();
        getMySubmissions(token, page, controller.signal).then(data => {
            if (!controller.signal.aborted) setResult({ page, retry, data });
        }).catch(error => {
            if (!controller.signal.aborted) setResult({ page, retry, error: error.message });
        });
        return () => controller.abort();
    }, [token, page, retry]);

    const current = result?.page === page && result.retry === retry ? result : null;
    const submissions = current?.data?.submissions;

    return (
        <section className="account-submissions" aria-labelledby="account-submissions-title">
            <div className="account-submissions-heading">
                <h2 id="account-submissions-title">My submissions</h2>
                <button type="button" className="account-secondary" disabled={!current}
                    onClick={() => setRetry(value => value + 1)}>
                    {current?.error ? "Try again" : "Refresh"}
                </button>
            </div>
            {!current && <p role="status">Loading submissions…</p>}
            {current?.error && <p role="alert" className="account-error">{current.error}</p>}
            {submissions?.length === 0 && <p>{page === 1 ? "No submissions to display yet." : "No submissions on this page."}</p>}
            {submissions?.length > 0 && (
                <ul className="account-submissions-list">
                    {submissions.map(submission => {
                        const date = formatDate(submission.created_at);
                        return (
                            <li key={submission.id}>
                                <strong>{submission.name}</strong>
                                <span className="account-submission-status">{statusLabels[submission.status] ?? "Unknown status"}</span>
                                {date && <time dateTime={submission.created_at}>{date}</time>}
                            </li>
                        );
                    })}
                </ul>
            )}
            {(page > 1 || current?.data?.hasMore) && (
                <div className="account-submissions-nav" role="group" aria-label="Submission pages">
                    <button type="button" disabled={page === 1} onClick={() => setPage(value => value - 1)}>Previous</button>
                    <span>Page {page}</span>
                    <button type="button" disabled={!current?.data?.hasMore} onClick={() => setPage(value => value + 1)}>Next</button>
                </div>
            )}
        </section>
    );
}
