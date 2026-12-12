'use strict';
importScripts('resonance.js', 'architecture.js');
self.onmessage = ({ data: id }) => {
  const data = packedArchitecture(id);
  self.postMessage(data, [data.vertices.buffer, ...data.indices.map((a) => a.buffer)]);
};
