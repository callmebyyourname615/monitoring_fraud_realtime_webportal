import { useEffect, useId, useRef, useState } from "react";
import { listActionLabels, type ListAction, type ListEntry, type ListKind } from "./list-data";
import { Button, Dialog, Icon } from "./portal-ui";

export default function ListDialog({
  kind,
  entry,
  scope,
  members,
  liveCore = false,
  close,
  preview,
}: {
  kind: ListAction;
  entry?: ListEntry;
  scope: string;
  members?: string[];
  liveCore?: boolean;
  close: () => void;
  preview: (values: Record<string, string>) => void;
}) {
  const [type, setType] = useState<ListKind>(entry?.kind ?? "Watchlist");
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  const hint = useId();
  const memberOptions =
    scope !== "All permitted members"
      ? [scope]
      : liveCore && members && members.length > 0
        ? [...new Set(members)]
        : ["TEST_A", "TEST_B"];
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);
  return (
    <Dialog title={liveCore ? listActionLabels[kind] : `${listActionLabels[kind]} · Mock`} close={close}>
      <form
        className="al-action-form"

        onSubmit={(event) => {
          event.preventDefault();
          const values = new FormData(event.currentTarget);
          if (
            !liveCore &&
            kind !== "revoke" &&
            String(values.get("until")) <= String(values.get("from"))
          ) {
            setError("Valid until must be later than valid from.");
            return;
          }
          const flat = Object.fromEntries(
            [...values.entries()].map(([k, v]) => [k, String(v).trim()]),
          );
          flat.kind = type === "Authorized restriction" ? "restriction" : "watch";
          preview(flat);
        }}
      >
        <div className="al-dialog-context">
          <Icon name={type === "Watchlist" ? "eye" : "shield"} size={19} />
          <div>
            <strong>{entry ? `${entry.id} · ${entry.token}` : "New fictional entry"}</strong>
            <p>{entry?.member ?? scope} · Independent review required</p>
          </div>
        </div>
        {kind === "propose" && (
          <>
            <label>
              <span>Entry type</span>
              <select value={type} onChange={(event) => setType(event.target.value as ListKind)}>
                <option>Watchlist</option>
                <option>Authorized restriction</option>
              </select>
            </label>
            <label>
              <span>Member scope</span>
              <select name="member">
                {memberOptions.map((member) => (
                  <option key={member}>{member}</option>
                ))}
              </select>
            </label>
            <label>
              <span>{liveCore ? "Account hash (12 hex chars)" : "Fictional account token"}</span>
              <input
                name="token"
                defaultValue={liveCore ? "" : "X-95"}
                minLength={liveCore ? 12 : undefined}
                maxLength={liveCore ? 12 : undefined}
                pattern={liveCore ? /^[0-9a-fA-F]{12}$/.source : "X-[0-9]{2,4}"}
                required
              />
            </label>
            {!liveCore && (
              <>
                <label>
                  <span>Issuer</span>
                  <input
                    name="issuer"
                    required
                    maxLength={180}
                    placeholder="Fictional issuer or review team"
                  />
                </label>
                <label>
                  <span>Direction scope</span>
                  <select name="direction">
                    <option>Any observed direction</option>
                    <option>Outgoing requests</option>
                    <option>Incoming requests</option>
                  </select>
                </label>
              </>
            )}
          </>
        )}
        {!liveCore && type === "Authorized restriction" && (
          <label>
            <span>
              {kind === "revoke"
                ? "Revocation authority reference"
                : "Fictional authority reference"}
            </span>
            <input
              name="authority"
              required
              pattern="AUTH-DEMO-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*"

              placeholder="AUTH-DEMO-06"
            />
          </label>
        )}
        {!liveCore && (
          <label>
            <span>Synthetic evidence reference</span>
            <input
              name="evidence"
              required
              maxLength={100}
              pattern="EVD-[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*"

              placeholder="EVD-LI-06"
            />
          </label>
        )}
        {!liveCore && kind !== "revoke" && (
          <>
            <label>
              <span>
                {kind === "renew" ? "New valid from" : "Proposed valid from"} <small>ICT</small>
              </span>
              <input name="from" type="datetime-local" required defaultValue="2026-12-18T09:00" />
            </label>
            <label>
              <span>
                {kind === "renew" ? "New valid until" : "Proposed valid until"} <small>ICT</small>
              </span>
              <input name="until" type="datetime-local" required defaultValue="2026-12-31T18:00" />
            </label>
          </>
        )}
        <label>
          <span>Reason</span>
          <textarea
            name="reason"
            required
            rows={3}
            maxLength={1500}
            placeholder="Explain the issuer, supporting context and proposed change."
          />
        </label>

        {error && (
          <p ref={errorRef} role="alert" tabIndex={-1} className="al-form-error">
            <Icon name="info" size={16} />
            {error}
          </p>
        )}
        <div className="al-form-actions">
          <Button onClick={close}>Cancel</Button>
          <Button type="submit" primary>
            {liveCore ? "Confirm action" : "Preview proposal"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
