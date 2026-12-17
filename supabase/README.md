# ALT Perfume · New Supabase project

Use your own empty Supabase project. These scripts implement the current React client contract. They do not import anyone else's Auth users, orders, inventory or database configuration. No deployment is required.

## 1. Create the project

1. Sign in to [Supabase](https://supabase.com/dashboard) with your own account. Choose your organization or create one and select **New project**.
2. Name the project `ALT Perfume`, generate a strong database password and save it privately in your password manager. Choose a region near your customers and review the selected plan. Create the project and wait until it is ready.
3. Make sure the project name and organization are yours. In the Data API settings, keep the Data API enabled and `public` in **Exposed schemas**. Keep `alt_private` out of this list. The setup explicitly grants access to the required tables and wrappers, so automatic grants on future tables are unnecessary. [API access guide](https://supabase.com/docs/guides/api/securing-your-api)

## 2. Install the database

Open **SQL Editor → New query** in the new project. Copy all of [01_setup.sql](01_setup.sql), including the first BEGIN and final COMMIT. Run the entire selection once using the default postgres database role.

The install creates six tables, access policies, grants, indexes, functions and four triggers. It adds products, orders and admin_notifications to the Realtime publication without replacing any members. It inserts 21 active product records with zero stock from the repository’s catalog. Images use the website's existing /images/products/ paths, so no Storage bucket is required.

**Stop on an error.** The installation is transactional. If the editor reports an aborted transaction, run `rollback;` in that session before diagnosing the original error. An existing schema or relation may mean the installation already succeeded or the wrong project is selected. Do not drop existing objects or rerun blindly. The verification file is safe to repeat.

## 3. Configure email signup and recovery

In **Authentication**, enable the Email provider and allow new email/password signups. Keep email confirmation enabled. In **URL Configuration** use the following values for local testing.

| Setting | Value |
| --- | --- |
| Site URL | `http://localhost:5173` |
| Allowed redirect | `http://localhost:5173` |
| Allowed redirect | `http://localhost:5173/reset-password` |

Use that exact host, scheme and port in the browser. A different port or 127.0.0.1 is a different origin. Signup uses the website root. Recovery uses /reset-password. Keep the default Supabase confirmation and recovery links unless you have a custom Auth integration. [Redirect URL guide](https://supabase.com/docs/guides/auth/redirect-urls)

For the first signup use the email of a project team member. Supabase’s default sender restricts recipients to the project team and has tight rate limits. Configure **custom SMTP** with a verified sender before testing external customer emails or inviting customers. Enter SMTP credentials only in Supabase. [SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp)

## 4. Connect this folder

Open the project's **Connect** dialog. Get the Project URL and the **publishable key**. [API key guide](https://supabase.com/docs/guides/api/api-keys)

Open PowerShell in the folder containing package.json. The following command preserves an existing local configuration.

```powershell
if (-not (Test-Path -LiteralPath '.env.local')) {
  Copy-Item -LiteralPath '.env.example' -Destination '.env.local'
}
notepad.exe .env.local
```

Fill in these two lines with your project's values, save and close the file. Leave .env.example blank.

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

Never use the database password, a secret key, a service-role key or a connection string in Vite. Keep .env.local private. Variables prefixed with VITE_ are bundled into the browser app.

Use Node 24. Run `npm ci` if dependencies have not been installed. Stop any running dev server and launch it again with the same port.

```powershell
npm.cmd run dev -- --port 5173 --strictPort
```

Visit [the local shop](http://localhost:5173/shop). Expect 21 visible products, initially sold out. If the port is occupied, stop the old local instance or align both the port and Auth redirects.

## 5. Make yourself the first administrator

1. Open [Login](http://localhost:5173/login) and choose **Create Account**. Register with your own team email. Confirm the email and sign in.
2. In Supabase, open **Authentication → Users**. Confirm the email and copy **User UID** for your own account. This is different from the project ID.
3. Open a fresh SQL Editor query. Copy [02_make_admin.sql](02_make_admin.sql). In the editor only, replace `REPLACE_WITH_YOUR_CONFIRMED_USER_UUID` with that UID, keeping the single quotes. Run the script. Confirm the returned list contains your UID with the admin role.
4. Sign out of ALT Perfume and sign back in. Visit [the admin dashboard](http://localhost:5173/admin). A Supabase dashboard membership and a website administrator role are separate.

All other signups begin as customers. Neither the client nor signup metadata can choose an admin role. To revoke access later, run the following only after verifying the target UID and keeping another trusted administrator.

```sql
update public.user_roles set role = 'customer'
where user_id = 'REPLACE_WITH_TARGET_UID'::uuid;
```

## 6. Verify and add inventory

Run [03_verify.sql](03_verify.sql) in a fresh SQL Editor query. It is read-only. It returns ten checks and a catalog count. Some SQL Editor versions show only the last result. Select and run the first statement through `order by check_name;` separately to see the checks. All ten should be true immediately after setup and promotion. The product-count check is a one-time baseline and may change after you edit the catalog.

In **Database → Publications**, confirm `supabase_realtime` contains `products`, `orders` and `admin_notifications`. If the tables are present but no updates arrive, verify Realtime is enabled and check the subscriber’s SELECT policy. [Realtime guide](https://supabase.com/docs/guides/realtime/postgres-changes)

Open **Admin → Products**, verify prices and fill in actual quantities. Click **Save Stock** for each. A product still needed for a cancellable order cannot be deleted. Deactivate it to hide it while preserving stock restoration. Historical order items retain purchase-time descriptions and prices after a product is edited or deleted.

## 7. Walk through the store

Use two browser profiles, one for the administrator and one for a different confirmed customer. Test before accepting real orders. Orders created here are real records in your own project. Use test contact details and a dedicated test product. Completed test orders count toward dashboard totals.

| Action | Expected result |
| --- | --- |
| Visit /admin as a customer | Access denied. A signed-out visitor reaches login. |
| Place a cash pickup order | No address required, free pickup and stock decreases. |
| Place a home delivery order | Address required. Single unit costs ₱10 to deliver. Two or more units ship free. |
| Open /history and the administrator’s bell | The buyer sees their order. Administrators receive a notification. |
| Advance an order in admin | Confirmed → Preparing → Ready for Pickup or Out for Delivery → Completed. Check the customer's open history updates. |
| Cancel a different placed or confirmed order | Reason required. Inventory returns once. No further changes after cancellation. |
| Set stock to zero | Add and checkout are blocked. |
| Request a password reset while signed out | The real email link opens /reset-password, and the new password works. |

### What the SQL enforces

- The browser can read active products. Only administrators may write products. Only the owner can edit their profile name or read their own role.
- The customer can read their orders and line items. Administrators can read all orders and only their own notifications. Direct client writes to orders, items and roles are denied. Functions check identity and admin role in the database. [Row security guide](https://supabase.com/docs/guides/database/postgres/row-level-security)
- `create_order` ignores client prices, combines duplicate product IDs and reserves stock in deterministic order. Insufficient inventory rolls back the entire order. The existing five-argument call has no idempotency key. Two independent submissions can both succeed if enough stock exists. After a lost response, check history before retrying.
- `update_order_status` and `cancel_order` lock the order before changing it. Matching milestones and notifications are recorded in the same transaction.
- Deleting an Auth account removes its profile, role and personal notifications. Historical orders retain the purchase-time contact and address with a null account link. Decide on a retention and deletion process before handling real customer information.

### Verification boundaries

The files were exercised on PostgreSQL 17.12 with local stand-ins for Supabase roles, Auth users and auth.uid(). The tests covered signup, all ten checks, isolation between buyers and administrators, blocked direct writes, pricing, validation, stock rollback, both fulfillment paths, cancellation, notifications and product deletion. Concurrent attempts to buy the last bottle produced one successful order, and competing cancellations produced one restock. Hosted Auth email delivery, the Data API and Realtime transport still need the live checks above.
