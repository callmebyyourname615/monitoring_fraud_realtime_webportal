import { useEffect, useRef, useState } from "react";
import { alertOwner, alertRequest, type AlertCommand, type AlertRecord } from "./alert-data";
import type { Case, Store } from "./demo-data";
import { Button, Dialog, Icon } from "./portal-ui";

export type AlertDialogKind =
  | "assign"
  | "escalate"
  | "close"
  | "reopen"
  | "create-case"
  | "link-case";
const titles: Record<AlertDialogKind, string> = {
  assign: "Assign alert",
  escalate: "Escalate alert",
  close: "Close alert",
  reopen: "Reopen alert",
  "create-case": "Create linked case",
  "link-case": "Link existing case",
};

export default function AlertActionDialog({
  kind,
  alert,
  store,
  liveCore = false,
  close,
  submit,
}: {
  kind: AlertDialogKind;
  alert: AlertRecord;
  store: Store;
  liveCore?: boolean;
  close: () => void;
  submit: (command: AlertCommand) => string | void;
}) {
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
  const eligible: Case[] = store.cases.filter(
    (item) => item.member === alert.member && !item.source && item.status !== "Resolved",
  );
  const linked = store.cases.find(
    (item) => item.source === alert.id && item.member === alert.member,
  );
  return (
    <Dialog title={liveCore ? titles[kind] : `${titles[kind]} · Mock`} close={close}>
      <form
        noValidate
        className="al-action-form"
        onSubmit={(event) => {
          event.preventDefault();
          const values = Object.fromEntries(
            [...new FormData(event.currentTarget).entries()].map(([key, value]) => [
              key,
              String(value).trim(),
            ]),
          );
          const message = submit({ ...values, kind });
          if (message) setError(message);
        }}
      >
        <div className="al-dialog-context">
          <Icon name="bell" size={17} />
          <div>
            <strong>
              {alert.id} · {alert.member}
            </strong>
            <p>
              {alertRequest(alert).ref} · {alert.category}
            </p>
          </div>
        </div>
        {kind === "assign" && (
          <label>
            <span>Next owner</span>
            <select name="owner" defaultValue={alertOwner(alert, store)}>
              <option value="Unassigned">Unassigned</option>
              <option value="AN-01">Alex North · Analyst</option>
              <option value="SUP-02">Sam Upton · Supervisor</option>
            </select>
          </label>
        )}
        {kind === "escalate" && (
          <label>
            <span>Escalation team</span>
            <select name="target">
              <option>Fraud operations lead</option>
              <option>On-call operations</option>
            </select>
          </label>
        )}
        {kind === "close" && (
          <label>
            <span>Resolution</span>
            <select name="resolution">
              <option>Reviewed — no further alert action</option>
              {liveCore && <option value="False positive">False positive</option>}
              {linked && <option>Handed off to a case</option>}
              {alert.id === "AL-03" && store.reconciled && (
                <option>Authoritative outcome received</option>
              )}
            </select>
          </label>
        )}
        {kind === "create-case" && (
          <label>
            <span>Case title</span>
            <input
              name="title"
              defaultValue={`Review ${alertRequest(alert).ref} · ${alert.member}`}
              required
              maxLength={180}
            />
          </label>
        )}
        {kind === "link-case" && (
          <label>
            <span>Eligible case · Same member</span>
            <select name="caseId" disabled={!eligible.length}>
              {eligible.length ? (
                eligible.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id} · {item.title}
                  </option>
                ))
              ) : (
                <option>No eligible open cases</option>
              )}
            </select>
          </label>
        )}
        <label>
          <span>
            {kind === "create-case"
              ? "Initial investigation note"
              : kind === "assign"
                ? "Assignment reason"
                : kind === "close"
                  ? "Closure reason"
                  : "Reason"}{" "}
          </span>
          <textarea
            name="reason"
            required
            rows={3}
            maxLength={1500}
            placeholder="Explain this action for the audit trail."
          />
        </label>
        {["escalate", "close", "reopen"].includes(kind) && (
          <label>
            <span>Member-facing update</span>
            <textarea
              name="memberMessage"
              rows={2}
              maxLength={800}
              placeholder="Only text entered here is shared with the member bank."
            />
          </label>
        )}

        {error && (
          <p ref={errorRef} tabIndex={-1} role="alert" className="al-form-error">
            <Icon name="info" size={16} />
            {error}
          </p>
        )}
        <div className="al-form-actions">
          <Button onClick={close}>Cancel</Button>
          <Button type="submit" primary disabled={kind === "link-case" && !eligible.length}>
            {liveCore ? "Confirm action" : "Preview action"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
