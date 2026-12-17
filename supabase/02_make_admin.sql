-- Run in the SQL Editor as the project owner AFTER confirming your account.
-- Replace the single placeholder with YOUR User UID from Authentication > Users.
-- Review the account in the dashboard before promoting it. Never use the project ID.
do $$
declare
  owner_uid uuid := 'REPLACE_WITH_YOUR_CONFIRMED_USER_UUID';
begin
  if not exists (
    select 1 from auth.users
    where id = owner_uid and email_confirmed_at is not null and email is not null
  ) then
    raise exception 'No confirmed email account with this UID in this project.';
  end if;
  update public.user_roles set role = 'admin' where user_id = owner_uid;
  if not found then raise exception 'Role row missing. Check the signup trigger.'; end if;
end;
$$;

select user_id, role from public.user_roles where role = 'admin';
