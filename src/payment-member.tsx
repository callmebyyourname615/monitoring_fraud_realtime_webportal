import BankLogo, { liveBanks } from "./bank-logo";

export default function PaymentMember({
  member,
  showName = true,
}: {
  member: string;
  showName?: boolean;
}) {
  return (
    <span className="payment-member">
      <span className="payment-bank-logo" aria-hidden="true">
        <BankLogo bank={member} />
      </span>
      {showName && <span>{liveBanks[member]?.name ?? member}</span>}
    </span>
  );
}
