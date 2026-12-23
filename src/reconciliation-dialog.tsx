import { useId } from "react";
import { Button, Dialog, Icon } from "./portal-ui";
import {
  reconciliationActionLabels,
  type ReconciliationAction,
  type ReconciliationRecord,
} from "./reconciliation-data";

export default function ReconciliationDialog({
  kind,
  record,
  close,
  preview,
}: {
  kind: ReconciliationAction;
  record: ReconciliationRecord;
  close: () => void;
  preview: () => void;
}) {
  const hint = useId();
  return (
    <Dialog title={`${reconciliationActionLabels[kind]} · Mock`} close={close}>
      <form
        className="al-action-form"

        onSubmit={(event) => {
          event.preventDefault();
          preview();
        }}
      >
        <div className="al-dialog-context">
          <Icon name="refresh" size={19} />
          <div>
            <strong>{record.request.ref}</strong>
            <p>
              {record.request.id} · {record.request.member}
            </p>
          </div>
        </div>
        {kind === "assign" && (
          <label>
            <span>Follow-up owner</span>
            <select
              name="owner"
              defaultValue={record.owner === "Unassigned" ? "AN-01" : record.owner}
            >
              <option value="AN-01">Alex North · Analyst</option>
              <option value="SUP-02">Sam Upton · Supervisor</option>
            </select>
          </label>
        )}
        <label>
          <span>{kind === "note" ? "Follow-up note" : "Reason"}</span>
          <textarea
            name="reason"
            rows={3}
            required
            maxLength={1500}
            placeholder="Document the follow-up context."
          />
        </label>

        <div className="al-form-actions">
          <Button onClick={close}>Cancel</Button>
          <Button primary type="submit">
            Preview action
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
