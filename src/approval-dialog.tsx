import { useId, useRef, useState } from "react";
import { approvalLabels, type ApprovalAction, type ApprovalRecord } from "./approval-data";
import { Button, Dialog, Facts } from "./portal-ui";
export default function ApprovalDialog({
  record,
  kind,
  close,
  preview,
}: {
  record: ApprovalRecord;
  kind: ApprovalAction;
  close: () => void;
  preview: () => void;
}) {
  const id = useId(),
    reason = useRef<HTMLTextAreaElement>(null);
  const [error, setError] = useState("");
  return (
    <Dialog title={approvalLabels[kind]} close={close}>
      <form
        className="al-action-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!reason.current?.value.trim()) {
            setError("Enter a review reason.");
            reason.current?.focus();
            return;
          }
          preview();
        }}
      >
        <Facts
          items={[
            ["Request", record.id],
            ["Frozen revision", record.version],
            ["Member scope", record.member],
            ["Proposer", record.author],
          ]}
        />
        <label htmlFor={id}>
          <span>Review reason</span>
          <textarea
            id={id}
            ref={reason}
            name="reason"
            required
            rows={4}
            maxLength={1500}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={() => setError("")}
          />
        </label>
        {error && (
          <p role="alert" id={`${id}-error`} className="text-block">
            {error}
          </p>
        )}
        <label className="av-confirm">
          <input type="checkbox" required />
          <span>I reviewed the exact revision and member scope.</span>
        </label>

        <div className="al-form-actions">
          <Button onClick={close}>Cancel</Button>
          <Button primary type="submit">
            {approvalLabels[kind]}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
