# context-ticker

A mod for Claude Code that draws your context window as a candlestick chart behind the chat.

- While the context window is roomy, the chart rallies in green.
- Past about 55% used, it stalls.
- Past about 72% used, it sells off in red.
- At 90% used, a CIRCUIT BREAKER banner appears.

The chart follows the real context percentage of the session. It is a picture of how full the window is, not a price of anything.

A fuel gauge in the lower left shows how much of your plan limit is left, for whichever window is fullest (5-hour, weekly or a spend limit). It turns amber at 70% used and red at 90%. It appears once the session has a reading, so it needs a subscription plan.

## Where it draws

The backdrop draws in the Claude desktop app's Code tab and in the mobile app. The terminal draws no backdrop.

## Install

At the prompt of a terminal session:

```
/plugin install context-ticker --marketplace zzzfbx2/context-ticker
```

From a shell:

```
claude plugin install context-ticker --marketplace zzzfbx2/context-ticker
```

In the desktop app: click + next to the prompt box, then Plugins, then Add marketplace with `zzzfbx2/context-ticker`, then Add plugin.

## Commands

- `/ticker 60` previews the chart at 60% used (any level from 0 to 100). The backdrop says PREVIEW while a preview is on.
- `/ticker limit 85` previews the fuel gauge with 85% of the plan limit used.
- `/ticker live` goes back to the real context window and plan limit.

## Turn it off

Disable `context-ticker` under `/plugin`, in the Installed tab.

## Notes

- It needs a Claude Code version that supports mods and theme backdrops.
- `hooks/make-colors.js` and `hooks/make-colors.d.ts` are the colour helper that ships with Claude Code's plugin-authoring skill, copied in unchanged.
