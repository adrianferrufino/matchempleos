-- Avisos de la negociación. Van aparte porque PostgreSQL no deja usar un valor nuevo en la misma migración que lo agrega.
alter type public.notification_kind add value 'chosen';
alter type public.notification_kind add value 'message';
alter type public.notification_kind add value 'proposal';
alter type public.notification_kind add value 'agreed';
alter type public.notification_kind add value 'ended';
