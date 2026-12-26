import { useId } from "react";
import { caseActionLabels, type CaseAction } from "./case-data";
import type { Case, Request } from "./demo-data";
import { Button, Dialog, Icon } from "./portal-ui";

export default function CaseActionDialog({
  kind,
  record,
  requests,
  scope,
  members,
  liveCore = false,
  close,
  preview,
}: {
  kind: CaseAction;
  record?: Case;
  requests: Request[];
  scope: string;
  members?: string[];
  liveCore?: boolean;
  close: () => void;
  preview: (values: Record<string, string>) => void;
}) {
  const hint = useId();
  const eligible = record
    ? requests.filter((row) => row.member === record.member && !record.links.includes(row.id))
    : [];
  const memberOptions =
    scope !== "All permitted members"
      ? [scope]
      : liveCore && members && members.length > 0
        ? [...new Set(members)]
        : ["TEST_A", "TEST_B"];
  return (
    <Dialog title={liveCore ? caseActionLabels[kind] : `${caseActionLabels[kind]} · Mock`} close={close}>
      <form
        className="al-action-form"

        onSubmit={(event) => {
          event.preventDefault();
          const values = Object.fromEntries(
            [...new FormData(event.currentTarget).entries()].map(([k, v]) => [k, String(v).trim()]),
          );
          preview(values);
        }}
      >
        <div className="al-dialog-context">
          <Icon name="briefcase" size={19} />
          <div>
            <strong>{record?.id ?? "New investigation"}</strong>
            <p>{record?.member ?? scope} · LAPNET internal</p>
          </div>
        </div>
        {kind === "create" && (
          <>
            <label>
              <span>Case title</span>
              <input
                name="title"
                required
                maxLength={180}
                placeholder="Describe the investigation"
              />
            </label>
            <label>
              <span>Member bank</span>
              <select name="member">
                {memberOptions.map((member) => (
                  <option key={member}>{member}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Category</span>
              <select name="category">
                {["Risk review", "Operational exception", "Member coordination"].map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Priority</span>
              <select name="priority">
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </label>
          </>
        )}
        {kind === "assign" && (
          <label>
            <span>Case owner</span>
            <select
              name="owner"
              defaultValue={record?.owner === "Unassigned" ? "AN-01" : record?.owner}
            >
              <option value="AN-01">Alex North · Analyst</option>
              <option value="SUP-02">Sam Upton · Supervisor</option>
            </select>
          </label>
        )}
        {kind === "escalate" && (
          <label>
            <span>Escalation team</span>
            <select name="team">
              <option>Fraud operations lead</option>
              <option>On-call operations</option>
            </select>
          </label>
        )}
        {kind === "resolve" && (
          <label>
            <span>Disposition</span>
            <select name="disposition">
              <option>Insufficient evidence</option>
              <option>Context reviewed · no further case action</option>
              <option>Handed off for further review</option>
            </select>
          </label>
        )}
        {kind === "link" && (
          <label>
            <span>Transaction · Same member</span>
            <select name="request" disabled={!eligible.length}>
              {eligible.length ? (
                eligible.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.id} · {row.ref}
                  </option>
                ))
              ) : (
                <option>No eligible transactions</option>
              )}
            </select>
          </label>
        )}
        {kind === "evidence" && (
          <>
            <label>
              <span>Synthetic evidence reference</span>
              <input
                name="reference"
                required
                pattern="EVD-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*"

                placeholder="EVD-CS-07"
              />
            </label>
            <label>
              <span>Evidence source</span>
              <input name="source" required maxLength={180} placeholder="Describe the source" />
            </label>
          </>
        )}
        {kind === "note" && (
          <label>
            <span>Visibility</span>
            <select name="visibility">
              <option>Internal</option>
              <option>Member-visible preview</option>
            </select>
          </label>
        )}
        <label>
          <span>
            {kind === "note"
              ? "Investigation note"
              : kind === "create"
                ? "Initial note"
                : "Reason"}{" "}
          </span>
          <textarea
            name="reason"
            required
            rows={3}
            maxLength={1500}
            placeholder="Document the context and your rationale."
          />
        </label>
        {kind === "resolve" && record?.links.includes("Q-03") && null}

        <div className="al-form-actions">
          <Button onClick={close}>Cancel</Button>
          <Button type="submit" primary disabled={kind === "link" && !eligible.length}>
            {liveCore ? "Confirm action" : "Preview action"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
