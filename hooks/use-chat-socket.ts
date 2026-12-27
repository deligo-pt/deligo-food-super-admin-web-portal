"use client";

import { getAdminSocket, getSocket } from "@/lib/socket";
import { TAdminSupportMessage } from "@/types/chat.type";
import {
  TSupportMessage,
  TUserModel,
  TUserTypingPayload,
} from "@/types/support.type";
import { File } from "node:buffer";
import { useEffect, useRef } from "react";
import { Socket } from "socket.io-client";

interface AdminProps {
  token: string;
  onMessage: (msg: TAdminSupportMessage) => void;
  onError?: (msg: string) => void;
}

export function useAdminChatSocket({ token, onMessage, onError }: AdminProps) {
  // The listeners below live as long as the screen; these keep them calling the
  // latest handlers.
  const onMessageRef = useRef(onMessage);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onMessageRef.current = onMessage;
    onErrorRef.current = onError;
  });

  useEffect(() => {
    const socket = getAdminSocket(token);
    const handleMessage = (msg: TAdminSupportMessage) =>
      onMessageRef.current(msg);
    const handleError = (e: { message: string }) =>
      onErrorRef.current?.(e.message);

    socket.emit("join-conversation", "admin-notifications-room");

    socket.on("incoming-notification", handleMessage);
    socket.on("chat-error", handleError);

    // This socket is shared with the top bar, so only our own listeners go.
    return () => {
      socket.off("incoming-notification", handleMessage);
      socket.off("chat-error", handleError);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

interface Props {
  ticketId?: string;
  token: string;
  onMessage: (msg: TSupportMessage) => void;
  onClosed: () => void;
  onRead: (data: { ticketId: string; userId: string; time: string }) => void;
  onError: (msg: string) => void;
  onTyping: (data: TUserTypingPayload) => void;
}

export function useChatSocket({
  ticketId,
  token,
  onMessage,
  onClosed,
  onError,
  onTyping,
  onRead,
}: Props) {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const socket = getSocket(token);
    socketRef.current = socket;

    socket.emit("join-conversation", { ticketId });

    socket.on("new-message", onMessage);
    socket.on("user-typing", onTyping);
    socket.on("read-update", onRead);
    socket.on("conversation-closed", onClosed);
    socket.on("chat-error", (e) => onError(e.message));

    return () => {
      socket.off("new-message");
      socket.off("user-typing");
      socket.off("read-update");
      socket.off("conversation-closed");
      socket.off("chat-error");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId, token]);

  const sendMessage = (payload: {
    ticketId: string;
    message: string;
    attachments?: File[];
    targetUserObjectId?: string;
    targetUserId: string;
    targetUserModel: TUserModel;
    messageType: TSupportMessage["messageType"];
  }) => {
    socketRef.current?.emit("send-message", payload);
  };

  const makeTyping = (isTyping: boolean) => {
    socketRef.current?.emit("typing", { ticketId, isTyping });
  };

  const markRead = () => {
    socketRef.current?.emit("mark-read", { ticketId });
  };

  const closeConversation = () => {
    socketRef.current?.emit("close-conversation", { ticketId });
  };

  const leaveConversation = () => {
    socketRef.current?.emit("leave-conversation", { ticketId });
  };

  return {
    sendMessage,
    markRead,
    makeTyping,
    closeConversation,
    leaveConversation,
  };
}
