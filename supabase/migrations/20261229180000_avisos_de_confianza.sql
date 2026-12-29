-- Avisos de cuando un acuerdo se cancela, termina o recibe una calificación. Van aparte por lo mismo que los anteriores.
alter type public.message_kind add value 'cancelled';
alter type public.message_kind add value 'finished';
alter type public.notification_kind add value 'cancelled';
alter type public.notification_kind add value 'finished';
alter type public.notification_kind add value 'rated';
