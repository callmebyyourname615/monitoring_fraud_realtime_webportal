import { useId } from "react";
import { appealActionLabels, eligibleAppealRequests, type AppealAction } from "./appeal-data";
import { appealFixtures, type AppealRecord } from "./appeal-fixtures";
import { Button, Dialog, Icon, lak } from "./portal-ui";

export default function AppealDialog({
  kind,
  record,
  scope,
  close,
  preview,
}: {
  kind: AppealAction;
  record?: AppealRecord;
  scope: string;
  close: () => void;
  preview: () => void;
}) {
  const hint = useId();
  const eligible = eligibleAppealRequests(scope);
  return (
    <Dialog title={`${appealActionLabels[kind]} · Mock`} close={close}>
      <form
        className="al-action-form"

        onSubmit={(event) => {
          event.preventDefault();
          preview();
        }}
      >
        <div className="al-dialog-context">
          <Icon name="file" size={19} />
          <div>
            <strong>{record?.id ?? "Payment review request"}</strong>
            <p>{record ? `${record.member} · ${record.ref}` : `${scope} · Mock preview`}</p>
          </div>
        </div>
        {kind === "submit" && (
          <>
            <label>
              <span>Blocked payment</span>
              <select name="request" disabled={!eligible.length}>
                {eligible.length ? (
                  eligible.map((request) => (
                    <option key={request.id} value={request.id}>
                      {request.id} · {request.member} · {lak(request.amount)}
                    </option>
                  ))
                ) : (
                  <option>No eligible blocked payments in this scope</option>
                )}
              </select>
            </label>
            {eligible.some((request) =>
              appealFixtures.some(
                (item) => item.requestId === request.id && item.member === request.member,
              ),
            ) && null}
          </>
        )}
        {kind === "assign" && (
          <label>
            <span>Reviewer</span>
            <select
              name="reviewer"
              defaultValue={record?.owner === "Unassigned" ? "AN-01" : record?.owner}
            >
              <option value="AN-01">Alex North · Analyst</option>
              <option value="SUP-02">Sam Upton · Supervisor</option>
            </select>
          </label>
        )}
        {["submit", "evidence"].includes(kind) && (
          <label>
            <span>Synthetic evidence reference</span>
            <input
              name="reference"
              required
              pattern="EVD-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*"

              placeholder="EVD-AP-05"
              maxLength={100}
            />
          </label>
        )}
        {kind === "resolve" && (
          <label>
            <span>Review disposition</span>
            <select name="disposition">
              <option>Review complete · Insufficient evidence</option>
              <option>Referred for independent verification</option>
              <option>No correction supported by available evidence</option>
            </select>
          </label>
        )}
        <label>
          <span>
            {kind === "submit"
              ? "Reason for review"
              : kind === "evidence"
                ? "Supporting context"
                : kind === "note"
                  ? "Internal note"
                  : "Internal review reason"}{" "}
          </span>
          <textarea
            name="reason"
            rows={3}
            required
            maxLength={1500}
            placeholder={
              kind === "submit" || kind === "evidence"
                ? "Describe the payment context and supporting reference."
                : "Document the rationale for the review."
            }
          />
        </label>
        {["request", "resolve"].includes(kind) && (
          <label>
            <span>Member-facing response</span>
            <textarea
              name="response"
              rows={3}
              required
              maxLength={1200}
              placeholder={
                kind === "request"
                  ? "Explain the supporting context the member should provide."
                  : "Explain the review outcome for the member bank."
              }
            />
          </label>
        )}

        <div className="al-form-actions">
          <Button onClick={close}>Cancel</Button>
          <Button primary type="submit" disabled={kind === "submit" && !eligible.length}>
            Preview action
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
