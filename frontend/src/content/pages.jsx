// Text for the company and policy pages. These are sensible starting
// templates for a small SaaS, not legal advice: have them reviewed before
// relying on them commercially.
import { Link } from 'react-router-dom';
import { CONTACT_EMAIL, ISSUES_URL, REPO_URL } from '../utils/site';

function ContactLink() {
  return CONTACT_EMAIL ? (
    <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
  ) : (
    <Link to="/contact">our contact page</Link>
  );
}

export const PAGES = {
  privacy: {
    title: 'Privacy policy',
    intro: 'What Klient collects, why, and the choices you have. In short: we collect only what the product needs, we never sell your data, and you can delete it.',
    body: (
      <>
        <h2>What we collect</h2>
        <ul>
          <li><strong>Account details:</strong> your name, email address and a securely hashed password.</li>
          <li><strong>Your work:</strong> the clients, projects, tasks, files and invoices you add.</li>
          <li><strong>Billing:</strong> if you pay for a plan by Easypaisa, NayaPay or bank transfer, we store the plan, amount, transaction ID and any screenshot you send, so we can confirm the payment. If you subscribe through Safepay, we store only your Safepay subscription ID. We never see card details or wallet PINs.</li>
          <li><strong>Technical logs:</strong> basic request logs used to keep the service secure and working.</li>
        </ul>
        <h2>How we use it</h2>
        <p>To run Klient: sign you in, show and store your work, send the emails you ask us to send (such as invoices and reminders), process payments and keep the service secure. We do not sell personal data or use it for advertising.</p>
        <h2>Your clients</h2>
        <p>You decide what your clients see. Share pages show only the project you shared, and you can turn a link off at any time. Client contact details you enter are used only to send the emails you choose to send.</p>
        <h2>Service providers</h2>
        <p>Klient runs on Vercel (hosting) and Neon (database). Online payments go through Safepay, and manual payments through the wallet or bank you choose. Each processes data only to provide its service to us.</p>
        <h2>Cookies and storage</h2>
        <p>Klient keeps your sign-in token and theme choice in your browser&apos;s local storage. We do not use tracking or advertising cookies.</p>
        <h2>Keeping and deleting data</h2>
        <p>Your data stays while your account is open. Ask us to delete your account and we will remove your data, except records we must keep by law (such as payment records).</p>
        <h2>Your rights</h2>
        <p>You can see, correct, export or delete your data. Contact us at <ContactLink /> and we will respond within 30 days.</p>
      </>
    ),
  },
  terms: {
    title: 'Terms of service',
    intro: 'The agreement between you and Klient when you use the service. Please read it; by creating an account you accept these terms.',
    body: (
      <>
        <h2>Your account</h2>
        <p>You must give accurate details and keep your password safe. You are responsible for activity under your account. You must be old enough to form a contract where you live.</p>
        <h2>Acceptable use</h2>
        <p>Do not use Klient to break the law, send spam, upload malware, or access data that is not yours. We may suspend accounts that put the service or other users at risk.</p>
        <h2>Your content</h2>
        <p>You own everything you put into Klient. You give us permission to store and display it only so we can provide the service to you and the people you share it with.</p>
        <h2>Plans and payment</h2>
        <ul>
          <li>Every new account gets a 30-day free trial with every feature and no card. After it, the account is read-only until a plan is paid for; nothing is deleted. Prices are on the <Link to="/pricing">pricing page</Link>.</li>
          <li>Pro and Business are paid monthly in advance. Manual payments do not renew by themselves.</li>
          <li>You can cancel at any time in Settings; Pro stays active until the end of the paid period.</li>
          <li>We may change prices with at least 30 days&apos; notice. Changes apply from your next billing period.</li>
        </ul>
        <h2>Availability</h2>
        <p>We work to keep Klient available and your data safe, but the service is provided &quot;as is&quot; without guarantees of uninterrupted operation. Keep your own copies of important documents.</p>
        <h2>Liability</h2>
        <p>To the extent the law allows, our total liability for any claim is limited to the amount you paid us in the 12 months before it.</p>
        <h2>Ending the agreement</h2>
        <p>You can stop using Klient and delete your account at any time. We may end or suspend accounts that break these terms.</p>
        <h2>Changes</h2>
        <p>If we change these terms in a meaningful way we will tell you before the change takes effect. Questions? Contact us at <ContactLink />.</p>
      </>
    ),
  },
  refunds: {
    title: 'Refund policy',
    intro: 'We want you to be happy paying for Klient. If you are not, here is how refunds work.',
    body: (
      <>
        <h2>14-day refund</h2>
        <p>If you upgrade to a paid plan and it is not right for you, contact us within 14 days of your first payment for a full refund.</p>
        <h2>Renewals</h2>
        <p>Monthly renewals are not refunded automatically, but if you forgot to cancel and have not used Pro since the renewal, ask and we will refund it.</p>
        <h2>Cancelling</h2>
        <p>Cancel any time from Settings → Plan &amp; billing → Manage subscription. You keep Pro until the end of the period you paid for and are not charged again.</p>
        <h2>How to ask</h2>
        <p>Contact us at <ContactLink /> with the email address on your account. Refunds go back to the original payment method, usually within 5 to 10 business days.</p>
      </>
    ),
  },
  security: {
    title: 'Security',
    intro: 'How Klient protects your account and your clients’ data.',
    body: (
      <>
        <h2>Accounts</h2>
        <ul>
          <li>Passwords are hashed with bcrypt and never stored in plain text.</li>
          <li>Sign-in tokens expire, and changing your password signs out every other device.</li>
          <li>Sign-in, sign-up and password reset are rate limited to slow down guessing.</li>
          <li>New accounts confirm their email address with a one-time code.</li>
        </ul>
        <h2>Data</h2>
        <ul>
          <li>All traffic uses HTTPS.</li>
          <li>Every record belongs to one account, and every request checks ownership, so one user can never read another&apos;s data.</li>
          <li>Files are private. They can be downloaded only by their owner, or through a share link the owner turned on.</li>
          <li>Share links use long random tokens and can be switched off at any time.</li>
        </ul>
        <h2>Payments</h2>
        <p>Manual payments are made in your own wallet or bank app; Klient only receives the transaction ID, and a plan switches on only after the payment is checked and confirmed. Card and wallet details entered on Safepay&apos;s checkout page never reach Klient&apos;s servers, and Safepay webhooks are verified with an HMAC-SHA512 signature before they can change a subscription.</p>
        <h2>Code</h2>
        <p>Klient&apos;s <a href={REPO_URL} target="_blank" rel="noreferrer">source code</a> is public and covered by automated tests that run on every change.</p>
        <h2>Reporting a problem</h2>
        <p>Found a vulnerability? Please report it privately at <ContactLink /> rather than in a public issue. We will reply quickly and credit you if you wish.</p>
      </>
    ),
  },
  about: {
    title: 'About Klient',
    intro: 'Klient is the client portal for freelancers: one place for projects, tasks, files and invoices, and one link your client can open.',
    body: (
      <>
        <h2>Why Klient exists</h2>
        <p>Freelancers spend too much time answering &quot;how is it going?&quot; and chasing invoices. Updates are scattered across email, chat and spreadsheets, and clients never know where things stand.</p>
        <p>Klient fixes that with one idea: <strong>keep your clients in the loop without extra work.</strong> You manage the project; your client opens a link and sees progress, files and what needs their approval. When the work is done, the invoice is one click away, and Klient reminds them if it is late.</p>
        <h2>What we believe</h2>
        <ul>
          <li><strong>Clear over clever.</strong> Every screen should make sense the first time.</li>
          <li><strong>Your client&apos;s time matters.</strong> No accounts, no apps, no training.</li>
          <li><strong>Fair pricing.</strong> A full 30-day free trial, then simple monthly plans in PKR.</li>
          <li><strong>Your data is yours.</strong> No ads, no selling data, and you can delete it any time.</li>
        </ul>
        <h2>Built in the open</h2>
        <p>Klient is built with React and Laravel, and the <a href={REPO_URL} target="_blank" rel="noreferrer">code is on GitHub</a>. Ideas and bug reports are welcome in the <a href={ISSUES_URL} target="_blank" rel="noreferrer">issue tracker</a>.</p>
      </>
    ),
  },
};
