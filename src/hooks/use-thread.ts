import useThreads from "./use-threads";

export const useThread = () => {
  const { threadId, setThreadId } = useThreads();
  return [threadId, setThreadId] as const;
};