# Login mock

Route `#login` uses the supplied AuthUI component in `src/components/ui/auth-fuse.tsx`.
Retain its split layout, neutral dark theme, minimal dark artwork, form typography,
password toggle, sign-in/sign-up switch, Google button and typewriter quote. Keep
the existing portal/sidebar design. Auth theme overrides stay inside `.auth-fuse`.

Validation is deferred: both forms use `noValidate` and no required constraints.
Mock Sign In opens the current persona's permitted demo landing page; Sign Up and
Google are previews only. No credentials are stored, logged or transmitted. The
sidebar's former Demo settings footer is now Log out, which opens this mock login.
Existing demo controls remain in the toolbar. The profile dialog offers Open login.

Copy stays in the central English/Lao catalog. Both form views use only the selected blue geometric image by Shubham Dhage.
There is no slideshow, rotation, image selector or Play/Pause control. The other
three slideshow JPGs and slideshow code were removed. Portal-specific Lao/English
quotes use the attribution LMPS Secure.
Assets are served from `public/auth`. Typewriter supports Lao graphemes and reduced
motion. A 350px form caps at its container on phones; short screens can scroll.
The top-right language switch offers Lao and English with the shared flag assets.
It uses the portal locale store, defaults to Lao on a fresh device, persists the
selection and updates both form views and the quote without clearing entered data.

Verified both form views in English/Lao at 375px, 844px landscape and 1440px,
password visibility, local assets, sidebar logout and mock sign-in navigation.
No document overflow or unlabeled visible inputs. TypeScript, locale checks and
production build pass. Backend authentication and validation remain deferred.

The Sign In submit button uses the portal primary blue and white text, with hover,
pressed and keyboard focus states. The action-color alias inherits from the root
portal token so the neutral auth theme cannot turn it white. Other buttons retain
their existing treatments.
