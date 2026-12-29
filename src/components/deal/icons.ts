import CalendarX from 'lucide-react-native/icons/calendar-x';
import CircleCheckBig from 'lucide-react-native/icons/circle-check-big';
import CircleX from 'lucide-react-native/icons/circle-x';
import Handshake from 'lucide-react-native/icons/handshake';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import UserCheck from 'lucide-react-native/icons/user-check';

/** Lo que puede pasar en una negociación. Se ve igual en la conversación, en las listas y en los avisos. */
export const dealIcons = {
  chosen: UserCheck,
  open: MessageCircle,
  agreed: Handshake,
  ended: CircleX,
  cancelled: CalendarX,
  finished: CircleCheckBig,
};
