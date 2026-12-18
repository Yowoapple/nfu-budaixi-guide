import { Stamps } from '../../services/stamps.js';
import { createTicket } from '../../ui/ticket/ticket.js';

const CLOSE_AFTER = 1100;

export function createStampFlow({ sheet, island }) {
  return {
    async open(trigger, stamp) {
      const ticket = createTicket();
      const pad = document.createElement('div');
      pad.className = 'stamp-pad';
      pad.append(ticket.element);
      let entry = (await Stamps.all())[stamp.id] || null;

      function showCollected() {
        ticket.show({
          stamp,
          entry,
          mode: 'collected',
          action: { label: '再蓋一次', icon: 'again', run: showRestamp },
        });
      }

      function showRestamp() {
        ticket.show({
          stamp,
          entry,
          mode: 'press',
          action: { label: '取消', icon: 'again', run: showCollected },
          async onCommit(look) {
            entry = (await Stamps.restamp(stamp.id, look)) || entry;
            showCollected();
            return entry;
          },
        });
      }

      function showFirst() {
        ticket.show({
          stamp,
          mode: 'press',
          async onCommit(look) {
            if (!pad.isConnected) return null;
            entry = await Stamps.collect(stamp.id, look);
            window.setTimeout(() => {
              if (!pad.isConnected) return;
              sheet.close();
              island.success({ title: `集到「${stamp.title}」`, detail: '到「我的」看看集章本' });
            }, CLOSE_AFTER);
            return entry;
          },
        });
      }

      if (entry) showCollected();
      else showFirst();

      sheet.open({ from: trigger, label: trigger.textContent.trim(), content: pad, elevated: true });
    },
  };
}
