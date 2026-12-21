import React from 'react';

/**
 * Set by the list a `QueueItem` sits in, such as `Plan`, so a running step can stop turning
 * while the list is folded
 */
const QueueItemListContext = React.createContext<{ isListExpanded: boolean }>({
  isListExpanded: true,
});

export { QueueItemListContext };
