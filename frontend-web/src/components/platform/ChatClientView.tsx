"use client";

import { useState, useEffect, useRef } from "react";
import { getRealtimeSocket } from "@/lib/socket";
import { getRealtimeTokenAction } from "@/lib/notifications/actions";
import {
  MessageSquare,
  Send,
  Paperclip,
  Camera,
  Search,
  Users,
  Megaphone,
  BookOpen,
  User,
  Plus,
  Loader2,
  FileText,
  Download,
  Sparkles,
  X,
  GraduationCap,
  Mail,
  UserPlus,
  Check,
  CheckCheck,
  ArrowLeft,
  History,
  Trash2,
  MoreVertical,
  AlertTriangle,
  ExternalLink,
  ShieldAlert,
  Play,
  Smile,
} from "lucide-react";
import { ChatConversation, ChatMessage, MessageDeliveryStatus, Profile } from "@/lib/types";
import {
  fetchUserConversationsAction,
  fetchConversationMessagesAction,
  sendMessageAction,
  createChatSignedUploadUrlAction,
  createClassConversationAction,
  getOrCreateDirectConversationAction,
  markConversationAsReadAction,
  deleteMessageAction,
  deleteConversationAction,
  toggleMessageReactionAction,
  fetchSupervisedConversationsAction,
  createSupervisedConversationAction,
} from "@/app/(platform)/messages/actions";
import {
  useUserConversations,
  useUserDirectory,
  useAvailableClassesAndSubjects,
} from "@/lib/hooks/useChatSWR";
import CameraCaptureModal from "@/components/platform/CameraCaptureModal";
import ChatMediaViewerModal, { MediaViewerItem } from "@/components/platform/ChatMediaViewerModal";
import {
  sanitizeInputText,
  checkMessageCompliance,
  parseMessageLinks,
} from "@/lib/chatSecurity";
import { compressImageFile } from "@/lib/imageCompressor";

interface ChatClientViewProps {
  currentUser: Profile;
  initialConversations?: ChatConversation[];
}

// ---------------------------------------------------------------------------
// Helper : Règle de monotonie des statuts (sending < sent < delivered < read)
// ---------------------------------------------------------------------------
function getStatusRank(status?: string): number {
  switch (status) {
    case "read":
    case "seen":
      return 3;
    case "delivered":
      return 2;
    case "sent":
      return 1;
    case "sending":
    default:
      return 0;
  }
}

function mergeStatus(
  currentStatus?: MessageDeliveryStatus,
  newStatus?: MessageDeliveryStatus
): MessageDeliveryStatus {
  const rCurrent = getStatusRank(currentStatus);
  const rNew = getStatusRank(newStatus);
  if (rCurrent >= rNew) {
    return (currentStatus === "seen" ? "read" : currentStatus) || "sent";
  }
  return (newStatus === "seen" ? "read" : newStatus) || "sent";
}

export default function ChatClientView({
  currentUser,
  initialConversations = [],
}: ChatClientViewProps) {
  // Hook SWR : Déduplication automatique (60s), cache mémoire et instantanéité 0ms
  const {
    conversations,
    setConversations,
    isLoading: loadingConversations,
    refreshConversations,
  } = useUserConversations(currentUser, initialConversations);

  const [activeConvId, setActiveConvId] = useState<string>(() => {
    if (initialConversations.length > 0) return initialConversations[0].id;
    if (typeof window !== "undefined") {
      try {
        const lastActive = localStorage.getItem(`monecole_active_conv_${currentUser.id}`);
        if (lastActive) return lastActive;
        const cached = localStorage.getItem(`monecole_convs_${currentUser.id}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed[0].id;
        }
      } catch (e) {}
    }
    return "";
  });

  // Vue Mobile : 'list' par défaut pour afficher d'abord la liste des conversations (comme WhatsApp / Instagram)
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");

  // Sauvegarde continue dans le cache local pour éliminer tout temps de chargement lors de la navigation
  useEffect(() => {
    if (typeof window !== "undefined" && conversations.length > 0) {
      try {
        localStorage.setItem(`monecole_convs_${currentUser.id}`, JSON.stringify(conversations));
      } catch (e) {}
    }
  }, [conversations, currentUser.id]);

  useEffect(() => {
    if (typeof window !== "undefined" && activeConvId) {
      try {
        localStorage.setItem(`monecole_active_conv_${currentUser.id}`, activeConvId);
      } catch (e) {}
    }
  }, [activeConvId, currentUser.id]);

  // Synchronisation des Refs pour éliminer tout risque de closure périmée dans les callbacks WebSockets
  const mobileViewRef = useRef(mobileView);
  useEffect(() => {
    mobileViewRef.current = mobileView;
  }, [mobileView]);

  const activeConvIdRef = useRef(activeConvId);
  useEffect(() => {
    activeConvIdRef.current = activeConvId;
  }, [activeConvId]);

  const conversationsRef = useRef<ChatConversation[]>(conversations);
  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  const supervisedConvsRef = useRef<ChatConversation[]>([]);

  // Messages & Pagination façon Instagram
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [uploadingAttachment, setUploadingAttachment] = useState(false);

  // Référence canal temps réel (prêt pour WebSockets NestJS / Socket.IO)
  const activeChatChannelRef = useRef<any>(null);
  const globalStreamChannelRef = useRef<any>(null);

  // Timer de Debounce pour l'accusé de lecture (800ms de visibilité continue)
  const readDebounceTimer = useRef<NodeJS.Timeout | null>(null);

  // Cache mémoire pour zapper instantanément entre conversations sans délai
  const messagesCache = useRef<{ [convId: string]: { data: ChatMessage[]; hasMore: boolean } }>({});
  // Séquenceur d'annulations des requêtes de messages obsolètes (Anti Race-Condition)
  const fetchSeqRef = useRef<number>(0);

  // Filtre et recherche
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | "direct" | "subject_channel" | "teachers_team" | "announcement" | "supervised">("all");
  const [supervisedConvs, setSupervisedConvs] = useState<ChatConversation[]>([]);
  useEffect(() => {
    supervisedConvsRef.current = supervisedConvs;
  }, [supervisedConvs]);
  const [loadingSupervised, setLoadingSupervised] = useState(false);
  const [supervisedModalOpen, setSupervisedModalOpen] = useState(false);
  const [supStudentId, setSupStudentId] = useState("");
  const [supTeacherId, setSupTeacherId] = useState("");
  const [supSubject, setSupSubject] = useState("");
  const [creatingSupervised, setCreatingSupervised] = useState(false);

  const isSupervisionStaff =
    currentUser.role === "ADMIN" ||
    currentUser.role === "VIE_SCOLAIRE" ||
    currentUser.role === "DIRECTION" ||
    currentUser.role === "SUPER_ADMIN";

  const loadSupervisedConvs = async () => {
    setLoadingSupervised(true);
    const res = await fetchSupervisedConversationsAction(searchQuery);
    if (res.success) {
      setSupervisedConvs(res.data);
    }
    setLoadingSupervised(false);
  };

  // Pièces jointes & Caméra
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [activeMediaViewer, setActiveMediaViewer] = useState<MediaViewerItem | null>(null);

  // Indicateur "En train d'écrire..."
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastTypingBroadcast = useRef<number>(0);

  // Modale Nouveau Salon ou Message Direct
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"class_room" | "direct_message">("class_room");

  // Modales de suppression façon Instagram
  const [messageToDelete, setMessageToDelete] = useState<ChatMessage | null>(null);
  const [deletingMessage, setDeletingMessage] = useState(false);
  const [conversationToDelete, setConversationToDelete] = useState<ChatConversation | null>(null);
  const [deletingConversation, setDeletingConversation] = useState(false);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);

  // Alerte de modération / sécurité
  const [moderationAlert, setModerationAlert] = useState<{ message: string; label?: string } | null>(null);

  // Données pour la création de Salon de Classe
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [roomType, setRoomType] = useState<"subject_channel" | "announcement">("subject_channel");
  const [customRoomTitle, setCustomRoomTitle] = useState("");
  const [initialRoomMessage, setInitialRoomMessage] = useState("");
  const [creatingRoom, setCreatingRoom] = useState(false);

  // Données pour Message Direct
  const [directorySearch, setDirectorySearch] = useState("");
  const [directoryRoleFilter, setDirectoryRoleFilter] = useState<"all" | "child_teachers" | "prof" | "admin" | "etudiant">(
    currentUser.role === "PARENT" ? "child_teachers" : "all"
  );
  const [startingDirectChat, setStartingDirectChat] = useState<string | null>(null);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [activeEmojiPickerMessageId, setActiveEmojiPickerMessageId] = useState<string | null>(null);

  const QUICK_EMOJIS = ["👍", "❤️", "👏", "💡", "🙏", "😂"];

  // Fermer le sélecteur d'émojis au clic extérieur
  useEffect(() => {
    const handleClickOutside = () => setActiveEmojiPickerMessageId(null);
    if (activeEmojiPickerMessageId) {
      window.addEventListener("click", handleClickOutside);
      return () => window.removeEventListener("click", handleClickOutside);
    }
  }, [activeEmojiPickerMessageId]);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = (smooth = true) => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight + 500,
        behavior: smooth ? "smooth" : ("instant" as any),
      });
    }
    if (messagesEndRef.current) {
      try {
        messagesEndRef.current.scrollIntoView({
          behavior: smooth ? "smooth" : "auto",
          block: "end",
        });
      } catch (e) {}
    }
  };

  // Auto-défilement instantané vers le bas dès que la liste des messages s'allonge
  useEffect(() => {
    scrollToBottom(true);
  }, [messages.length]);

  const activeConversation =
    conversations.find((c) => c.id === activeConvId) ||
    supervisedConvs.find((c) => c.id === activeConvId);

  // ---------------------------------------------------------------------------
  // Pilier 4 : Debounce de 800ms sur l'émission de l'accusé de lecture
  // ---------------------------------------------------------------------------
  const scheduleReadReceipt = (conversationId: string) => {
    if (readDebounceTimer.current) clearTimeout(readDebounceTimer.current);

    readDebounceTimer.current = setTimeout(() => {
      const isStillViewing =
        activeConvIdRef.current === conversationId &&
        (mobileViewRef.current === "chat" || (typeof window !== "undefined" && window.innerWidth >= 768)) &&
        (typeof document === "undefined" || document.visibilityState === "visible");

      if (isStillViewing) {
        // A. Mise à jour atomique en base avec GREATEST(last_read_at, now())
        markConversationAsReadAction(conversationId).catch(() => {});

        // B. Diffusion éphémère sur le canal chat:{id} et sur le stream global persistant
        if (activeChatChannelRef.current) {
          try {
            activeChatChannelRef.current.send({
              type: "broadcast",
              event: "read_receipt",
              payload: { readerId: currentUser.id, conversationId },
            });
          } catch (e) {}
        }

        if (globalStreamChannelRef.current) {
          try {
            globalStreamChannelRef.current.send({
              type: "broadcast",
              event: "read_receipt",
              payload: { readerId: currentUser.id, conversationId },
            });
          } catch (e) {}
        }

        // C. Mettre à jour localement le compteur non-lu de cette conversation à 0
        setConversations((prev) =>
          prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
        );

        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("chat:read_state_changed"));
        }
      }
    }, 800);
  };

  // Annuler le debounce si l'utilisateur quitte le salon
  const cancelReadReceipt = () => {
    if (readDebounceTimer.current) {
      clearTimeout(readDebounceTimer.current);
      readDebounceTimer.current = null;
    }
  };

  // Synchronisation de la sélection initiale active avec lecture immédiate et validation
  useEffect(() => {
    if (conversations.length === 0 && supervisedConvs.length === 0) return;

    const exists =
      conversations.some((c) => c.id === activeConvId) ||
      supervisedConvs.some((c) => c.id === activeConvId);
    if (!activeConvId || !exists) {
      const firstConv =
        categoryFilter === "supervised" && supervisedConvs.length > 0
          ? supervisedConvs[0]
          : conversations[0] || supervisedConvs[0];
      if (!firstConv) return;
      setActiveConvId(firstConv.id);

      if (
        conversations.some((c) => c.id === firstConv.id) &&
        typeof window !== "undefined" &&
        (window.innerWidth >= 768 || mobileView === "chat")
      ) {
        setConversations((prev) => {
          const updated = prev.map((c) => (c.id === firstConv.id ? { ...c, unreadCount: 0 } : c));
          const totalUnread = updated.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
          window.dispatchEvent(
            new CustomEvent("chat:read_state_changed", { detail: { unreadCount: totalUnread } })
          );
          return updated;
        });
        markConversationAsReadAction(firstConv.id).catch(() => {});
      }
    }
  }, [conversations, supervisedConvs, categoryFilter, activeConvId, mobileView]);

  // ---------------------------------------------------------------------------
  // Sélection d'une conversation : Synchronisation instantanée
  // ---------------------------------------------------------------------------
  const handleSelectConversation = (convId: string) => {
    if (convId === activeConvId) return;

    cancelReadReceipt();

    // 1. Basculer immédiatement l'état visuel vers le nouveau salon
    const cached = messagesCache.current[convId];
    if (cached && cached.data && cached.data.length > 0) {
      setMessages(cached.data);
      setHasMoreMessages(cached.hasMore);
      setLoadingMessages(false);
      setTimeout(() => scrollToBottom(false), 20);
    } else {
      // Vider immédiatement les anciens messages du salon précédent pour éviter toute confusion
      setMessages([]);
      setHasMoreMessages(false);
      setLoadingMessages(true);
    }

    setActiveConvId(convId);
    setMobileView("chat");
    setHeaderMenuOpen(false);

    // 2. Réinitialiser IMMÉDIATEMENT le compteur non-lu de cette conversation à 0 (0ms)
    setConversations((prev) => {
      const updated = prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c));
      const totalUnread = updated.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("chat:read_state_changed", { detail: { unreadCount: totalUnread } })
        );
      }
      return updated;
    });

    // Envoi immédiat de l'accusé de lecture au serveur en tâche de fond
    markConversationAsReadAction(convId).catch(() => {});

    // Planifier l'accusé de lecture continu
    scheduleReadReceipt(convId);
  };

  // Synchronisation continue du cache mémoire avec l'état réel des messages
  useEffect(() => {
    if (!activeConvId || messages.length === 0) return;
    const valid = messages.filter((m) => m.conversationId === activeConvId && m.status !== "sending");
    if (valid.length > 0) {
      messagesCache.current[activeConvId] = {
        data: valid,
        hasMore: hasMoreMessages,
      };
    }
  }, [messages, hasMoreMessages, activeConvId]);

  // Déclencher le debounce quand la vue mobile bascule sur 'chat' ou quand la fenêtre reprend le focus
  useEffect(() => {
    if (mobileView === "chat" && activeConvId) {
      scheduleReadReceipt(activeConvId);
    } else {
      cancelReadReceipt();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && activeConvIdRef.current) {
        scheduleReadReceipt(activeConvIdRef.current);
      } else {
        cancelReadReceipt();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      cancelReadReceipt();
    };
  }, [mobileView, activeConvId]);

  // Données SWR pour la modale Nouveau Salon / Message Direct (Cachées et Dédupliquées)
  const { availableClasses, availableSubjects, isLoadingClasses } = useAvailableClassesAndSubjects(actionModalOpen);
  const { directoryUsers, isLoadingDirectory: loadingDirectory } = useUserDirectory(currentUser, actionModalOpen);

  useEffect(() => {
    if (availableClasses.length > 0 && !selectedClassId) {
      setSelectedClassId(availableClasses[0].id);
    }
  }, [availableClasses, selectedClassId]);

  // Adapter les matières quand la classe change
  const subjectsForSelectedClass = availableSubjects.filter(
    (s) => s.classGroupId === selectedClassId
  );

  useEffect(() => {
    if (subjectsForSelectedClass.length > 0) {
      setSelectedSubjectId(subjectsForSelectedClass[0].id);
    } else {
      setSelectedSubjectId("");
    }
  }, [selectedClassId]);

  // Chargement des messages par conversation
  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      setLoadingMessages(false);
      return;
    }

    const currentSeq = ++fetchSeqRef.current;
    const cached = messagesCache.current[activeConvId];

    // 1. Affichage immédiat du cache s'il existe (0 ms, sans spinner bloquant)
    if (cached && cached.data && cached.data.length > 0) {
      setMessages(cached.data);
      setHasMoreMessages(cached.hasMore);
      setLoadingMessages(false);
      setTimeout(() => scrollToBottom(false), 20);
    } else {
      setMessages([]);
      setHasMoreMessages(false);
      setLoadingMessages(true);
    }

    // 2. Synchronisation avec protection anti race-condition
    fetchConversationMessagesAction(activeConvId, { limit: 20 })
      .then((res) => {
        if (fetchSeqRef.current !== currentSeq) return;

        if (res.success && res.data) {
          setMessages((prev) => {
            const currentConv =
            conversationsRef.current.find((c) => c.id === activeConvId) ||
            supervisedConvsRef.current.find((c) => c.id === activeConvId);
            const merged = res.data.map((d) => {
              const prevMsg = prev.find((p) => p.id === d.id);
              const resolvedSender =
                d.sender ||
                prevMsg?.sender ||
                (d.senderId === currentUser.id
                  ? currentUser
                  : currentConv?.participants?.find((p) => p.id === d.senderId) || null);

              return {
                ...d,
                sender: resolvedSender,
                status: mergeStatus(prevMsg?.status, d.status),
                isSeen: prevMsg?.isSeen || d.isSeen,
              };
            });

            const pendingLocal = prev.filter(
              (p) => p.status === "sending" && !res.data.some((d) => d.id === p.id)
            );

            const finalMessages = [...merged, ...pendingLocal];
            messagesCache.current[activeConvId] = {
              data: finalMessages.filter((m) => m.status !== "sending"),
              hasMore: res.hasMore,
            };
            return finalMessages;
          });

          setHasMoreMessages(res.hasMore);
          setTimeout(() => scrollToBottom(false), 40);
        }
      })
      .catch((err) => {
        console.error("fetchConversationMessagesAction error:", err);
      })
      .finally(() => {
        if (fetchSeqRef.current === currentSeq) {
          setLoadingMessages(false);
        }
      });

    return () => {
      cancelReadReceipt();
      activeChatChannelRef.current = null;
    };
  }, [activeConvId]);

  // Émettre l'événement "typing" lors de la saisie sur le canal dédié chat:{id}
  const handleTypingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessageText(e.target.value);
    if (!activeConvId || !activeChatChannelRef.current) return;

    const now = Date.now();
    if (now - lastTypingBroadcast.current > 2000) {
      lastTypingBroadcast.current = now;
      try {
        activeChatChannelRef.current.send({
          type: "broadcast",
          event: "typing",
          payload: {
            userId: currentUser.id,
            userName: `${currentUser.firstName || ""} ${currentUser.lastName || ""}`.trim() || "Un membre",
          },
        });
      } catch (err) {}
    }
  };

  // Charger les messages plus anciens (Pagination vers le haut façon Instagram)
  const handleLoadOlderMessages = async () => {
    if (loadingOlderMessages || !hasMoreMessages || messages.length === 0 || !activeConvId) return;

    setLoadingOlderMessages(true);
    try {
      const oldestDate = messages[0].createdAt;
      const res = await fetchConversationMessagesAction(activeConvId, {
        limit: 20,
        before: oldestDate,
      });

      if (res.success && res.data.length > 0) {
        setMessages((prev) => {
          const currentConv =
            conversationsRef.current.find((c) => c.id === activeConvId) ||
            supervisedConvsRef.current.find((c) => c.id === activeConvId);
          const merged = res.data.map((d) => {
            const prevMsg = prev.find((p) => p.id === d.id);
            const resolvedSender =
              d.sender ||
              prevMsg?.sender ||
              (d.senderId === currentUser.id
                ? currentUser
                : currentConv?.participants?.find((p) => p.id === d.senderId) || null);

            return {
              ...d,
              sender: resolvedSender,
              status: mergeStatus(prevMsg?.status, d.status),
              isSeen: prevMsg?.isSeen || d.isSeen,
            };
          });
          const existingNotReturned = prev.filter((p) => !res.data.some((d) => d.id === p.id));
          return [...merged, ...existingNotReturned];
        });

        setHasMoreMessages(res.hasMore);

        if (messagesCache.current[activeConvId]) {
          messagesCache.current[activeConvId] = {
            data: [...res.data, ...messagesCache.current[activeConvId].data],
            hasMore: res.hasMore,
          };
        }
      } else {
        setHasMoreMessages(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingOlderMessages(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Temps réel Socket.IO (API Gateway :4000) + repli reconnexion réseau
  // ---------------------------------------------------------------------------
  const socketRef = useRef<any>(null);

  useEffect(() => {
    let active = true;
    let cleanup: (() => void) | undefined;

    getRealtimeTokenAction()
      .then((token) => {
        if (!active || !token) return;
        const socket = getRealtimeSocket(token);
        if (!socket) return;
        socketRef.current = socket;

        if (activeConvIdRef.current) {
          socket.emit("conversation:join", { conversationId: activeConvIdRef.current });
        }

        const onNewMessage = (payload: { conversationId: string; message: ChatMessage }) => {
          if (!payload?.message || !payload.conversationId) return;
          if (payload.conversationId === activeConvIdRef.current) {
            setMessages((prev) => {
              if (prev.some((m) => m.id === payload.message.id)) return prev;
              // Si c'est notre propre message, remplacer la bulle optimiste locale (évite le doublon)
              if (payload.message.senderId === currentUser.id) {
                const optimisticIdx = prev.findIndex(
                  (m) =>
                    m.senderId === currentUser.id &&
                    (m.status === "sending" ||
                      String(m.id).startsWith("temp-") ||
                      String(m.id).startsWith("local-")) &&
                    (m.content || "") === (payload.message.content || "")
                );
                if (optimisticIdx !== -1) {
                  const next = [...prev];
                  next[optimisticIdx] = {
                    ...payload.message,
                    sender: prev[optimisticIdx].sender || payload.message.sender,
                    status: "sent",
                    isSeen: prev[optimisticIdx].isSeen,
                  };
                  return next;
                }
                // Si le message optimiste a déjà été remplacé avec même contenu dans les 5 dernières secondes
                const duplicateRecent = prev.some(
                  (m) =>
                    m.senderId === currentUser.id &&
                    (m.content || "") === (payload.message.content || "") &&
                    Math.abs(
                      new Date(m.createdAt).getTime() -
                        new Date(payload.message.createdAt).getTime()
                    ) < 5000
                );
                if (duplicateRecent) return prev;
              }
              return [...prev, { ...payload.message, status: "read", isSeen: true }];
            });
            if (payload.message.senderId !== currentUser.id) {
              markConversationAsReadAction(payload.conversationId).catch(() => {});
            }
            setTimeout(() => scrollToBottom(true), 20);
          }
          fetchUserConversationsAction().then((res) => {
            if (res.success && res.data) setConversations(res.data);
          });
        };

        const onMessageRead = (payload: { conversationId: string; userId: string }) => {
          if (!payload?.conversationId || payload.userId === currentUser.id) return;
          if (payload.conversationId === activeConvIdRef.current) {
            setMessages((prev) =>
              prev.map((m) =>
                m.senderId === currentUser.id ? { ...m, isSeen: true, status: "read" } : m
              )
            );
          }
        };

        const onConversationsUpdated = () => {
          fetchUserConversationsAction().then((res) => {
            if (res.success && res.data) setConversations(res.data);
          });
        };

        const onConnect = () => {
          if (activeConvIdRef.current) {
            socket.emit("conversation:join", { conversationId: activeConvIdRef.current });
          }
        };

        socket.on("connect", onConnect);
        socket.on("message:new", onNewMessage);
        socket.on("message:read", onMessageRead);
        socket.on("conversations:updated", onConversationsUpdated);

        cleanup = () => {
          socket.off("connect", onConnect);
          socket.off("message:new", onNewMessage);
          socket.off("message:read", onMessageRead);
          socket.off("conversations:updated", onConversationsUpdated);
        };
      })
      .catch(() => {});

    return () => {
      active = false;
      cleanup?.();
    };
  }, []);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !activeConvId) return;
    socket.emit("conversation:join", { conversationId: activeConvId });
    return () => {
      socket.emit("conversation:leave", { conversationId: activeConvId });
    };
  }, [activeConvId]);

  useEffect(() => {
    const handleOnlineRecovery = () => {
      fetchUserConversationsAction().then((res) => {
        if (res.success && res.data) setConversations(res.data);
      });
      if (activeConvIdRef.current) {
        fetchConversationMessagesAction(activeConvIdRef.current).then((res) => {
          if (res.success && res.data) setMessages(res.data);
        });
      }
    };

    window.addEventListener("online", handleOnlineRecovery);
    return () => window.removeEventListener("online", handleOnlineRecovery);
  }, []);

  // Gestion du fichier joint avec compression automatique
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      let file = e.target.files[0];
      if (file.type.startsWith("image/")) {
        // Compression automatique des photos de smartphones (> 5Mo -> ~300Ko)
        file = await compressImageFile(file);
        setAttachmentPreview(URL.createObjectURL(file));
      } else {
        setAttachmentPreview(null);
      }
      setAttachmentFile(file);
    }
  };

  const handleCameraCapture = async (file: File) => {
    const compressed = await compressImageFile(file);
    setAttachmentFile(compressed);
    setAttachmentPreview(URL.createObjectURL(compressed));
  };

  // ---------------------------------------------------------------------------
  // Pilier 1 : Envoi de message avec ID STABLE + Upload Direct 0ms Optimiste
  // ---------------------------------------------------------------------------
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const textToSend = sanitizeInputText(messageText);
    const fileToSend = attachmentFile;
    const previewToSend = attachmentPreview;

    if ((!textToSend && !fileToSend) || !activeConvId) return;

    // SÉCURITÉ & MODÉRATION : Bloquer les insultes, menaces et vulgarités
    if (textToSend) {
      const compliance = checkMessageCompliance(textToSend);
      if (!compliance.isAllowed) {
        setModerationAlert({
          message: compliance.reason || "Votre message contient des propos non autorisés.",
          label: compliance.matchedLabel,
        });
        return;
      }
    }

    // 1. Génération de l'ID DÉFINITIF côté client dès le clic
    const stableMessageId = crypto.randomUUID();
    const localAttachmentUrl = previewToSend || (fileToSend ? URL.createObjectURL(fileToSend) : undefined);
    const localAttachmentName = fileToSend?.name ? sanitizeInputText(fileToSend.name, 100) : undefined;

    // 2. Message optimiste affiché INSTANTANÉMENT (0 ms)
    const optimisticMsg: ChatMessage = {
      id: stableMessageId,
      conversationId: activeConvId,
      senderId: currentUser.id,
      content: textToSend || (fileToSend ? "📎 Pièce jointe partagée" : ""),
      attachmentUrl: localAttachmentUrl,
      attachmentName: localAttachmentName,
      createdAt: new Date().toISOString(),
      sender: currentUser,
      isSeen: false,
      status: "sending",
    };

    // 3. Insertion synchrone dans la liste des messages
    setMessages((prev) => {
      if (prev.some((m) => m.id === stableMessageId)) return prev;
      return [...prev, optimisticMsg];
    });

    // 4. Libération IMMÉDIATE du champ de texte et de la prévisualisation (l'utilisateur peut taper sans attendre)
    setMessageText("");
    setAttachmentFile(null);
    setAttachmentPreview(null);
    setTimeout(() => scrollToBottom(true), 10);

    // 5. Mise à jour immédiate de la liste des conversations locale
    setConversations((prev) => {
      const updated = prev.map((c) =>
        c.id === activeConvId
          ? {
              ...c,
              lastMessage: optimisticMsg,
              updatedAt: new Date().toISOString(),
            }
          : c
      );
      return updated.sort((a, b) => {
        const timeA = new Date(a.lastMessage?.createdAt || a.updatedAt).getTime();
        const timeB = new Date(b.lastMessage?.createdAt || b.updatedAt).getTime();
        return timeB - timeA;
      });
    });

    // 6. Pipeline d'upload et d'envoi asynchrone non-bloquant
    (async () => {
      try {
        let attachmentUrl = "";
        let attachmentName = localAttachmentName || "";

        if (fileToSend) {
          // A. Téléversement direct via URL pré-signée si disponible (futur MinIO / NestJS)
          try {
            const signedRes = await createChatSignedUploadUrlAction({
              conversationId: activeConvId,
              fileName: fileToSend.name,
              fileType: fileToSend.type,
            });

            if (signedRes.success && signedRes.signedUrl && signedRes.publicUrl) {
              const directUpload = await fetch(signedRes.signedUrl, {
                method: "PUT",
                headers: {
                  "Content-Type": fileToSend.type || "application/octet-stream",
                },
                body: fileToSend,
              });

              if (directUpload.ok) {
                attachmentUrl = signedRes.publicUrl;
                attachmentName = fileToSend.name;
              }
            }
          } catch (directErr) {
            console.warn("Direct signed upload fallback to API route:", directErr);
          }

          // B. Repli automatique si l'upload direct a rencontré une restriction
          if (!attachmentUrl) {
            const formData = new FormData();
            formData.append("file", fileToSend);
            formData.append("folder", "chat");
            formData.append("assignmentId", activeConvId);

            const uploadRes = await fetch("/api/assignments/upload", {
              method: "POST",
              body: formData,
            });

            const uploadData = await uploadRes.json();
            if (uploadData.success && uploadData.fileUrl) {
              attachmentUrl = uploadData.fileUrl;
              attachmentName = uploadData.fileName;
            } else {
              throw new Error(uploadData.error || "Échec du téléversement du fichier.");
            }
          }

          // C. Diffuser la pièce jointe confirmée sur le stream global pour les pairs
          if (globalStreamChannelRef.current) {
            try {
              globalStreamChannelRef.current.send({
                type: "broadcast",
                event: "stream_msg",
                payload: {
                  message: {
                    ...optimisticMsg,
                    attachmentUrl: attachmentUrl,
                    attachmentName: attachmentName,
                  },
                },
              });
            } catch (e) {}
          }
        } else {
          // Si message texte pur : diffusion P2P instantanée immédiate
          if (globalStreamChannelRef.current) {
            try {
              globalStreamChannelRef.current.send({
                type: "broadcast",
                event: "stream_msg",
                payload: {
                  message: {
                    ...optimisticMsg,
                    attachmentUrl: undefined,
                  },
                },
              });
            } catch (e) {}
          }
        }

        // 7. Enregistrement en base de données (Server Action allégée avec after())
        const res = await sendMessageAction({
          id: stableMessageId,
          conversationId: activeConvId,
          content: textToSend,
          attachmentUrl: attachmentUrl || undefined,
          attachmentName: attachmentName || undefined,
        });

        if (res.success && res.data) {
          setMessages((prev) =>
            prev.map((m) => {
              if (m.id === stableMessageId) {
                return {
                  ...m,
                  sender: currentUser,
                  attachmentUrl: attachmentUrl || m.attachmentUrl,
                  attachmentName: attachmentName || m.attachmentName,
                  status: mergeStatus(m.status, "sent"),
                };
              }
              return m;
            })
          );
        } else {
          throw new Error(res.error || "Erreur lors de l'envoi du message.");
        }
      } catch (err: any) {
        console.error("Envoi de message échoué:", err);
        setMessages((prev) => prev.filter((m) => m.id !== stableMessageId));
        alert(err?.message || "Erreur lors de l'envoi du message.");
        if (globalStreamChannelRef.current) {
          try {
            globalStreamChannelRef.current.send({
              type: "broadcast",
              event: "message_retracted",
              payload: { messageId: stableMessageId, conversationId: activeConvId },
            });
          } catch (e) {}
        }
      }
    })();
  };

  // ---------------------------------------------------------------------------
  // Supprimer un message façon Instagram (Unsend pour tout le monde)
  // ---------------------------------------------------------------------------
  const confirmDeleteMessage = async () => {
    if (!messageToDelete) return;
    const targetMsg = messageToDelete;
    setDeletingMessage(true);

    // 1. Optimistic removal local (0ms)
    setMessages((prev) => prev.filter((m) => m.id !== targetMsg.id));
    setMessageToDelete(null);

    // 2. Diffusion Realtime vers tous les clients
    if (globalStreamChannelRef.current) {
      try {
        globalStreamChannelRef.current.send({
          type: "broadcast",
          event: "message_deleted",
          payload: { messageId: targetMsg.id, conversationId: targetMsg.conversationId },
        });
      } catch (e) {}
    }
    if (activeChatChannelRef.current) {
      try {
        activeChatChannelRef.current.send({
          type: "broadcast",
          event: "message_deleted",
          payload: { messageId: targetMsg.id, conversationId: targetMsg.conversationId },
        });
      } catch (e) {}
    }

    // 3. Persistance SQL
    try {
      const res = await deleteMessageAction(targetMsg.id);
      if (!res.success) {
        alert(res.error || "Impossible de supprimer ce message.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingMessage(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Supprimer une conversation / salon façon Instagram
  // ---------------------------------------------------------------------------
  const confirmDeleteConversation = async () => {
    if (!conversationToDelete) return;
    const targetConv = conversationToDelete;
    setDeletingConversation(true);

    // 1. Optimistic removal
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== targetConv.id);
      if (activeConvId === targetConv.id) {
        setActiveConvId(remaining.length > 0 ? remaining[0].id : "");
      }
      return remaining;
    });
    setConversationToDelete(null);
    setHeaderMenuOpen(false);

    // 2. Realtime broadcast
    if (globalStreamChannelRef.current) {
      try {
        globalStreamChannelRef.current.send({
          type: "broadcast",
          event: "conversation_deleted",
          payload: { conversationId: targetConv.id },
        });
      } catch (e) {}
    }

    // 3. Persistance SQL
    try {
      const res = await deleteConversationAction(targetConv.id);
      if (!res.success) {
        alert(res.error || "Impossible de supprimer cette discussion.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingConversation(false);
    }
  };

  // 1. Créer un salon de classe
  const handleCreateClassRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || creatingRoom) return;

    setCreatingRoom(true);
    try {
      const selectedClassObj = availableClasses.find((c) => c.id === selectedClassId);
      const selectedSubjectObj = availableSubjects.find((s) => s.id === selectedSubjectId);

      let title = customRoomTitle.trim();
      if (!title) {
        if (roomType === "announcement") {
          title = `📢 Annonces — ${selectedClassObj?.name || "Classe"}`;
        } else {
          title = `📚 Salon ${selectedSubjectObj?.name || "Matière"} — ${selectedClassObj?.name || "Classe"}`;
        }
      }

      const res = await createClassConversationAction({
        type: roomType,
        title,
        classId: selectedClassId,
        subjectId: roomType === "subject_channel" ? selectedSubjectId : undefined,
        initialMessage: initialRoomMessage.trim(),
      });

      if (res.success && res.data) {
        setConversations((prev) => [res.data as any, ...prev.filter((c) => c.id !== res.data?.id)]);
        handleSelectConversation(res.data.id);
        setActionModalOpen(false);
        setCustomRoomTitle("");
        setInitialRoomMessage("");
        refreshConversations();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCreatingRoom(false);
    }
  };

  // 2. Démarrer une discussion privée directe 1-à-1 avec redirection immédiate si elle existe déjà
  const handleStartDirectChat = async (targetUserId: string) => {
    // 1. Chercher si la conversation existe déjà localement dans les conversations actives
    const existingConv = conversations.find(
      (c) =>
        c.type === "direct" &&
        c.participants &&
        c.participants.some((p) => p.id === targetUserId)
    );

    if (existingConv) {
      // Redirection instantanée 0ms !
      handleSelectConversation(existingConv.id);
      setActionModalOpen(false);
      return;
    }

    // 2. Affichage de l'état de chargement et création serveur
    setStartingDirectChat(targetUserId);
    try {
      const res = await getOrCreateDirectConversationAction(targetUserId);
      if (res.success && res.data) {
        setConversations((prev) => {
          if (prev.some((c) => c.id === res.data?.id)) return prev;
          return [res.data as any, ...prev];
        });
        handleSelectConversation(res.data.id);
        setActionModalOpen(false);
        refreshConversations();
      }
    } catch (err) {
      console.error("handleStartDirectChat error:", err);
    } finally {
      setStartingDirectChat(null);
    }
  };

  // 3. Ajouter ou retirer une réaction Emoji (Like / Toggle 0ms)
  const handleToggleReaction = async (messageId: string, emoji: string) => {
    setActiveEmojiPickerMessageId(null);

    // Mise à jour optimiste locale instantanée (0ms)
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== messageId) return m;

        const currentReactions = m.reactions || [];
        const existingReaction = currentReactions.find((r) => r.emoji === emoji);

        let newReactions = [...currentReactions];
        if (existingReaction) {
          if (existingReaction.hasReacted) {
            // Retirer
            if (existingReaction.count <= 1) {
              newReactions = newReactions.filter((r) => r.emoji !== emoji);
            } else {
              newReactions = newReactions.map((r) =>
                r.emoji === emoji
                  ? {
                      ...r,
                      count: r.count - 1,
                      hasReacted: false,
                      userIds: r.userIds.filter((id) => id !== currentUser.id),
                    }
                  : r
              );
            }
          } else {
            // Ajouter
            newReactions = newReactions.map((r) =>
              r.emoji === emoji
                ? {
                    ...r,
                    count: r.count + 1,
                    hasReacted: true,
                    userIds: [...r.userIds, currentUser.id],
                  }
                : r
            );
          }
        } else {
          // Nouveau
          newReactions.push({
            emoji,
            count: 1,
            hasReacted: true,
            userIds: [currentUser.id],
          });
        }

        return { ...m, reactions: newReactions };
      })
    );

    try {
      const res = await toggleMessageReactionAction(messageId, emoji);
      if (res.success && res.data) {
        if (globalStreamChannelRef.current) {
          try {
            globalStreamChannelRef.current.send({
              type: "broadcast",
              event: "reaction_toggled",
              payload: {
                messageId,
                conversationId: activeConvId,
                reactions: res.data,
              },
            });
          } catch (e) {}
        }
      }
    } catch (err) {
      console.error("handleToggleReaction error:", err);
    }
  };

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case "PROF":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-turquoise/15 text-teal-dark border border-turquoise/20">Enseignant 🎓</span>;
      case "SUPER_ADMIN":
      case "DIRECTION":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-800 border border-purple-200">Direction 🛡️</span>;
      case "VIE_SCOLAIRE":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-200">Vie Scolaire 📋</span>;
      case "ADMIN":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-orange/15 text-orange-dark border border-orange/20">Administration 🛡️</span>;
      case "PARENT":
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">Parent 👨‍👩‍👧</span>;
      case "ETUDIANT":
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-navy/5 text-navy/60">Élève 🎒</span>;
    }
  };

  const formatConversationTitle = (c: ChatConversation) => {
    if (c.type === "direct" && c.participants && c.participants.length > 0) {
      const other = c.participants.find((p) => p.id !== currentUser.id);
      if (other) {
        const roleLabel =
          other.role === "PROF"
            ? "Professeur"
            : other.role === "SUPER_ADMIN" || other.role === "DIRECTION"
            ? "Direction"
            : other.role === "VIE_SCOLAIRE"
            ? "Vie Scolaire"
            : other.role === "ADMIN"
            ? "Administration"
            : other.role === "PARENT"
            ? "Parent"
            : "Élève";
        return `✉️ ${other.firstName || ""} ${other.lastName || ""} (${roleLabel})`;
      }
    }
    return c.title;
  };

  const getConvIcon = (type: string) => {
    switch (type) {
      case "supervised":
        return <ShieldAlert className="w-4 h-4 text-red-600" />;
      case "announcement":
        return <Megaphone className="w-4 h-4 text-orange" />;
      case "teachers_team":
        return <GraduationCap className="w-4 h-4 text-purple-600" />;
      case "subject_channel":
        return <BookOpen className="w-4 h-4 text-turquoise" />;
      case "direct":
      default:
        return <User className="w-4 h-4 text-purple-600" />;
    }
  };

  const formatMessageTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  };

  const filteredConversations =
    categoryFilter === "supervised"
      ? supervisedConvs.filter(
          (c) => !searchQuery || c.title?.toLowerCase().includes(searchQuery.toLowerCase())
        )
      : conversations.filter((c) => {
          // Sécurité UI : un Parent ne voit jamais les salons de classe des élèves
          if (
            currentUser.role === "PARENT" &&
            (c.type === "class" || c.type === "subject_channel")
          ) {
            return false;
          }
          if (categoryFilter !== "all") {
            if (categoryFilter === "teachers_team") {
              if (c.channelScope !== "teachers_team" && c.type !== "teachers_team") return false;
            } else if (c.type !== categoryFilter) {
              return false;
            }
          }
          if (searchQuery && !c.title?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
          return true;
        });

  const filteredDirectory = directoryUsers.filter((u: any) => {
    // Filtrage RBAC strict sur l'annuaire "Nouveau message"
    if (currentUser.role === "PARENT") {
      if (u.role === "ETUDIANT" || u.role === "PARENT") return false;
    } else if (currentUser.role === "ETUDIANT") {
      if (u.role === "PROF" || u.role === "ETUDIANT" || u.role === "PARENT") return false;
    }

    if (directoryRoleFilter === "child_teachers") {
      if (!u.isChildTeacher) return false;
    } else if (directoryRoleFilter === "admin") {
      if (u.role !== "ADMIN" && u.role !== "VIE_SCOLAIRE" && u.role !== "DIRECTION" && u.role !== "SUPER_ADMIN") return false;
    } else if (directoryRoleFilter !== "all" && u.role !== directoryRoleFilter) {
      return false;
    }

    if (
      directorySearch &&
      !u.firstName?.toLowerCase().includes(directorySearch.toLowerCase()) &&
      !u.lastName?.toLowerCase().includes(directorySearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });
  const canDeleteActiveConv =
    activeConversation &&
    (activeConversation.type === "direct" ||
      activeConversation.createdBy === currentUser.id ||
      currentUser.role === "PROF" ||
      currentUser.role === "ADMIN" ||
      currentUser.role === "VIE_SCOLAIRE" ||
      currentUser.role === "DIRECTION" ||
      currentUser.role === "SUPER_ADMIN");

  return (
    <div className="space-y-6">
      {/* En-tête Page Cartouche Propre & Solide : masqué sur mobile quand on est dans un salon actif pour libérer 100% de la hauteur */}
      <div
        className={`bg-white rounded-3xl p-6 sm:p-7 border border-navy/10 shadow-sm items-start sm:items-center justify-between gap-4 ${
          mobileView === "chat" ? "hidden md:flex" : "flex flex-col sm:flex-row"
        }`}
      >
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-turquoise/10 text-teal-dark font-black text-[11px] uppercase tracking-wider border border-turquoise/20">
            <MessageSquare className="w-3.5 h-3.5 text-turquoise" />
            Échanges Pédagogiques &amp; Directs
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-navy tracking-tight">
            Messagerie &amp; Salons
          </h1>
          <p className="text-xs sm:text-sm text-navy/80 font-bold">
            {currentUser.role === "PARENT"
              ? "Échangez avec l'administration et les professeurs de votre enfant."
              : currentUser.role === "ETUDIANT"
              ? "Échangez avec l'administration et participez à vos salons de classe."
              : "Échangez en direct avec vos professeurs, vos collègues ou l'administration."}
          </p>
        </div>

        {/* Bouton Nouveau Salon / Discussion (Direction & Profs uniquement pour les salons, tous pour Message Direct) */}
        <button
          onClick={() => setActionModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-teal-dark to-turquoise hover:from-teal-dark/90 hover:to-turquoise/90 text-white text-xs font-black shadow-md hover:shadow-lg transition-all cursor-pointer w-full sm:w-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>
            {currentUser.role === "PARENT" || currentUser.role === "ETUDIANT"
              ? "Nouveau Message Direct"
              : "Nouvelle Discussion / Salon"}
          </span>
        </button>
      </div>

      {/* Interface Principale Chat */}
      <div
        className={`bg-white rounded-2xl sm:rounded-3xl border border-navy/10 shadow-sm overflow-hidden flex flex-col md:grid md:grid-cols-12 ${
          mobileView === "chat"
            ? "h-[calc(100dvh-140px)] md:h-[calc(100vh-210px)]"
            : "h-[calc(100dvh-190px)] md:h-[calc(100vh-210px)]"
        } min-h-[420px] max-h-[920px]`}
      >
        {/* ========================================================================= */}
        {/* COLONNE GAUCHE : Liste des conversations                                 */}
        {/* ========================================================================= */}
        <div
          className={`w-full md:col-span-5 lg:col-span-4 border-r border-navy/10 flex-col h-full overflow-hidden bg-slate-50 ${
            mobileView === "chat" ? "hidden md:flex" : "flex"
          }`}
        >
          {/* Recherche */}
          <div className="p-3 sm:p-4 border-b border-navy/10 space-y-2.5 bg-white shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-navy/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Rechercher un salon ou contact..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 hover:bg-white focus:bg-white border border-navy/15 rounded-2xl text-xs font-medium text-navy placeholder:text-navy/40 focus:border-turquoise outline-none shadow-2xs transition-all"
              />
            </div>

            {/* Filtres de catégorie */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <button
                onClick={() => setCategoryFilter("all")}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-all shrink-0 cursor-pointer ${
                  categoryFilter === "all"
                    ? "bg-navy text-white shadow-2xs"
                    : "bg-white text-navy/60 hover:bg-white/80 border border-navy/5"
                }`}
              >
                Tous ({conversations.length})
              </button>
              <button
                onClick={() => setCategoryFilter("direct")}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1 ${
                  categoryFilter === "direct"
                    ? "bg-purple-600 text-white shadow-2xs"
                    : "bg-white text-navy/60 hover:bg-white/80 border border-navy/5"
                }`}
              >
                <User className="w-3 h-3" />
                Privé
              </button>
              {currentUser.role !== "PARENT" && (
                <button
                  onClick={() => setCategoryFilter("subject_channel")}
                  className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1 ${
                    categoryFilter === "subject_channel"
                      ? "bg-turquoise text-white shadow-2xs"
                      : "bg-white text-navy/60 hover:bg-white/80 border border-navy/5"
                  }`}
                >
                  <BookOpen className="w-3 h-3" />
                  Matières
                </button>
              )}
              {(currentUser.role === "PROF" || currentUser.role === "ADMIN" || currentUser.role === "VIE_SCOLAIRE" || currentUser.role === "DIRECTION" || currentUser.role === "SUPER_ADMIN") && (
                <button
                  onClick={() => setCategoryFilter("teachers_team")}
                  className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1 ${
                    categoryFilter === "teachers_team"
                      ? "bg-purple-700 text-white shadow-2xs"
                      : "bg-white text-navy/60 hover:bg-white/80 border border-navy/5"
                  }`}
                >
                  <GraduationCap className="w-3 h-3" />
                  Équipes Profs
                </button>
              )}
              <button
                onClick={() => setCategoryFilter("announcement")}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1 ${
                  categoryFilter === "announcement"
                    ? "bg-orange text-white shadow-2xs"
                    : "bg-white text-navy/60 hover:bg-white/80 border border-navy/5"
                }`}
              >
                <Megaphone className="w-3 h-3" />
                Annonces
              </button>
              {isSupervisionStaff && (
                <button
                  onClick={() => {
                    setCategoryFilter("supervised");
                    loadSupervisedConvs();
                  }}
                  className={`px-3 py-1 rounded-xl text-[11px] font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1 ${
                    categoryFilter === "supervised"
                      ? "bg-red-600 text-white shadow-2xs"
                      : "bg-red-50 text-red-700 hover:bg-red-100 border border-red-200"
                  }`}
                >
                  <ShieldAlert className="w-3 h-3" />
                  Supervision Mineurs
                </button>
              )}
            </div>
            {categoryFilter === "supervised" && isSupervisionStaff && (
              <div className="pt-2 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-red-700 font-bold">
                  Échanges élèves encadrés (audit mineurs)
                </span>
                <button
                  type="button"
                  onClick={() => setSupervisedModalOpen(true)}
                  className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold cursor-pointer"
                >
                  + Canal encadré
                </button>
              </div>
            )}
          </div>

          {/* Liste Scrollable */}
          <div className="flex-1 overflow-y-auto divide-y divide-navy/5 overscroll-contain">
            {loadingConversations || (categoryFilter === "supervised" && loadingSupervised) ? (
              <div className="p-8 text-center text-navy/50 space-y-3 flex flex-col items-center justify-center">
                <Loader2 className="w-6 h-6 animate-spin text-turquoise" />
                <p className="text-xs font-bold text-navy/70">Chargement de vos discussions...</p>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-navy/40 space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-turquoise/10 text-turquoise flex items-center justify-center mx-auto">
                  <MessageSquare className="w-6 h-6" />
                </div>
                <div className="font-bold text-navy text-sm">Aucune discussion pour le moment</div>
                <p className="text-xs text-navy/60 max-w-xs mx-auto">
                  Démarrez un échange direct avec un professeur, un élève ou l&apos;administration.
                </p>
                <button
                  onClick={() => setActionModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-teal-dark to-turquoise text-white text-xs font-black shadow-sm hover:shadow-md transition-all cursor-pointer mt-2"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Démarrer une discussion</span>
                </button>
              </div>
            ) : (
              filteredConversations.map((c) => {
                const isActive = c.id === activeConvId;
                const hasUnread = Boolean(c.unreadCount && c.unreadCount > 0);

                return (
                  <div
                    key={c.id}
                    onClick={() => handleSelectConversation(c.id)}
                    className={`p-3.5 sm:p-4 transition-all cursor-pointer flex items-start gap-3 hover:bg-white/80 active:scale-[0.99] select-none group relative ${
                      isActive ? "bg-white border-l-4 border-l-turquoise shadow-2xs" : ""
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-2xs ${
                        isActive
                          ? "bg-turquoise/20 text-teal-dark font-black"
                          : "bg-white text-navy/60 border border-navy/5"
                      }`}
                    >
                      {getConvIcon(c.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <h4
                          className={`text-xs truncate ${
                            isActive
                              ? "font-black text-navy"
                              : hasUnread
                              ? "font-black text-navy"
                              : "font-bold text-navy/80"
                          }`}
                        >
                          {formatConversationTitle(c) || "Discussion"}
                        </h4>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {c.lastMessage && (
                            <span className="text-[10px] text-navy/40 font-medium">
                              {formatMessageTime(c.lastMessage.createdAt)}
                            </span>
                          )}
                          {hasUnread && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-white text-[10px] font-black flex items-center justify-center shadow-xs">
                              {c.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>

                      <p
                        className={`text-[11px] truncate ${
                          hasUnread ? "font-bold text-navy" : "text-navy/50"
                        }`}
                      >
                        {c.lastMessage
                          ? `${
                              c.lastMessage.sender?.firstName ||
                              (c.lastMessage.senderId === currentUser.id ? "Moi" : "Membre")
                            } : ${c.lastMessage.content}`
                          : "Aucun message pour le moment"}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* COLONNE 2/2 : ZONE DE TCHAT ACTIVE (MESSAGES + ENVOI) */}
        {/* ========================================================================= */}
        <div
          className={`w-full md:col-span-7 lg:col-span-8 flex flex-col h-full bg-slate-50 overflow-hidden ${
            mobileView === "list" ? "hidden md:flex" : "flex"
          }`}
        >
          {activeConversation ? (
            <>
              {/* En-tête de la discussion avec bouton Retour Mobile & Options */}
              <div className="p-3 sm:p-4 border-b border-navy/10 flex items-center justify-between gap-3 bg-white shrink-0 z-20 relative">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    onClick={() => {
                      cancelReadReceipt();
                      setMobileView("list");
                    }}
                    className="md:hidden p-2 -ml-1 rounded-xl text-navy/70 hover:text-navy hover:bg-navy/5 cursor-pointer shrink-0"
                    title="Retour aux salons"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>

                  <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-dark flex items-center justify-center font-black shadow-2xs border border-turquoise/20 shrink-0">
                    {getConvIcon(activeConversation.type)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-black text-navy flex items-center gap-1.5 truncate">
                      <span className="truncate">{formatConversationTitle(activeConversation)}</span>
                      {activeConversation.type === "announcement" && (
                        <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-orange/15 text-orange-dark shrink-0">
                          Officiel
                        </span>
                      )}
                      {activeConversation.type === "direct" && (
                        <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-purple-100 text-purple-700 shrink-0">
                          Privé
                        </span>
                      )}
                    </h3>
                    <p className="text-[10px] sm:text-[11px] text-navy/50 truncate">
                      {activeConversation.class?.name
                        ? `Classe : ${activeConversation.class.name}`
                        : activeConversation.type === "supervised"
                        ? "Échange encadré — Surveillé par l'administration"
                        : activeConversation.type === "direct"
                        ? "Discussion privée 1-à-1 sécurisée"
                        : "Espace d'échange École SoutienPlus"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-[10px] sm:text-[11px] text-navy/40 font-bold hidden sm:flex items-center gap-1.5 shrink-0">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>En direct</span>
                  </div>

                  {/* Menu Options façon Instagram */}
                  <div className="relative">
                    <button
                      onClick={() => setHeaderMenuOpen((prev) => !prev)}
                      className="p-2 rounded-xl text-navy/40 hover:text-navy hover:bg-navy/5 cursor-pointer transition-colors"
                      title="Options de la discussion"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {headerMenuOpen && (
                      <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-2xl shadow-xl border border-navy/10 py-1.5 z-30 animate-in fade-in zoom-in-95 duration-100">
                        {canDeleteActiveConv ? (
                          <button
                            onClick={() => {
                              setHeaderMenuOpen(false);
                              setConversationToDelete(activeConversation);
                            }}
                            className="w-full px-4 py-2.5 text-left text-xs font-bold text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>
                              {activeConversation.type === "direct"
                                ? "Supprimer cette discussion"
                                : "Supprimer ce salon"}
                            </span>
                          </button>
                        ) : (
                          <div className="px-4 py-2 text-[11px] text-navy/40 font-medium">
                            Discussion sécurisée &amp; surveillée
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Bandeau permanent de surveillance pour les échanges encadrés (Prof ↔ Élève mineur) */}
              {activeConversation.type === "supervised" && (
                <div className="px-3.5 sm:px-4 py-2 bg-red-50 border-b border-red-200 flex items-center gap-2 text-[11px] text-red-800 font-bold shrink-0">
                  <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                  <span>
                    {isSupervisionStaff
                      ? "Mode supervision en lecture seule : cet échange entre professeur et élève est auditable par l'administration, sans possibilité d'y écrire."
                      : "Échange encadré : pour la protection des mineurs, ces messages sont visibles et surveillés par l'administration scolaire."}
                  </span>
                </div>
              )}

              {/* Conteneur de messages avec scroll ultra-optimisé */}
              <div
                ref={chatContainerRef}
                className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4 overscroll-contain"
              >
                {(() => {
                  const visibleMessages = messages.filter((m) => m.conversationId === activeConvId);

                  if (loadingMessages) {
                    return (
                      <div className="h-full flex flex-col justify-start p-3 sm:p-6 space-y-6">
                        {/* Badge discret animé indiquant le chargement */}
                        <div className="flex items-center justify-center pt-2">
                          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-sm border border-navy/10 shadow-xs text-xs font-bold text-navy/70 animate-pulse">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-turquoise" />
                            <span>Chargement des échanges...</span>
                          </div>
                        </div>

                        {/* Simulation élégante de bulles de messages (Skeleton Loader) */}
                        <div className="space-y-5 animate-pulse">
                          {/* Message 1 (Gauche) */}
                          <div className="flex items-start gap-2.5 max-w-[80%] mr-auto">
                            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-navy/10 shrink-0" />
                            <div className="space-y-1.5 flex-1">
                              <div className="flex items-center gap-2">
                                <div className="h-3 w-24 bg-navy/15 rounded-full" />
                                <div className="h-2.5 w-12 bg-navy/10 rounded-full" />
                              </div>
                              <div className="p-3 bg-white border border-navy/5 rounded-2xl rounded-tl-xs shadow-xs space-y-2 w-64 sm:w-80">
                                <div className="h-2.5 w-full bg-navy/10 rounded-full" />
                                <div className="h-2.5 w-4/5 bg-navy/10 rounded-full" />
                              </div>
                            </div>
                          </div>

                          {/* Message 2 (Droite - Moi) */}
                          <div className="flex items-start gap-2.5 max-w-[70%] ml-auto flex-row-reverse">
                            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-teal-200/60 shrink-0" />
                            <div className="space-y-1.5 flex-1 flex flex-col items-end">
                              <div className="h-3 w-16 bg-navy/15 rounded-full" />
                              <div className="p-3 bg-teal-50 border border-turquoise/20 rounded-2xl rounded-tr-xs shadow-xs space-y-1.5 w-48 sm:w-60">
                                <div className="h-2.5 w-full bg-teal-200/60 rounded-full" />
                                <div className="h-2.5 w-3/5 bg-teal-200/60 rounded-full" />
                              </div>
                            </div>
                          </div>

                          {/* Message 3 (Gauche) */}
                          <div className="flex items-start gap-2.5 max-w-[85%] mr-auto">
                            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-navy/10 shrink-0" />
                            <div className="space-y-1.5 flex-1">
                              <div className="flex items-center gap-2">
                                <div className="h-3 w-28 bg-navy/15 rounded-full" />
                                <div className="h-2.5 w-14 bg-navy/10 rounded-full" />
                              </div>
                              <div className="p-3 bg-white border border-navy/5 rounded-2xl rounded-tl-xs shadow-xs space-y-2 w-72 sm:w-96">
                                <div className="h-2.5 w-full bg-navy/10 rounded-full" />
                                <div className="h-2.5 w-5/6 bg-navy/10 rounded-full" />
                                <div className="h-2.5 w-1/2 bg-navy/10 rounded-full" />
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  if (visibleMessages.length === 0) {
                    const isReadonlyView =
                      activeConversation.isReadonlyForMembers ||
                      ((activeConversation.type === "announcement" ||
                        (activeConversation.type as string) === "parent_announcements") &&
                        (currentUser.role === "PARENT" || currentUser.role === "ETUDIANT")) ||
                      (activeConversation.type === "supervised" && isSupervisionStaff);
                    return (
                      <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
                          <MessageSquare className="w-6 h-6" />
                        </div>
                        <div className="font-bold text-navy text-sm">
                          {isReadonlyView
                            ? "Aucune annonce publiée pour le moment"
                            : "Démarrez la conversation !"}
                        </div>
                        <p className="text-xs text-navy/60 max-w-xs">
                          {isReadonlyView
                            ? "Les communications officielles de l'école et des professeurs apparaîtront ici."
                            : "Envoyez votre premier message ou une question ci-dessous."}
                        </p>
                      </div>
                    );
                  }

                  return visibleMessages.map((msg) => {
                    const isMe = msg.senderId === currentUser.id;
                    const canDelete =
                      isMe ||
                      currentUser.role === "ADMIN" ||
                      currentUser.role === "VIE_SCOLAIRE" ||
                      currentUser.role === "DIRECTION" ||
                      currentUser.role === "SUPER_ADMIN" ||
                      currentUser.role === "PROF";

                    // Résolution robuste du profil de l'expéditeur
                    const senderProfile = isMe
                      ? currentUser
                      : msg.sender || activeConversation?.participants?.find((p) => p.id === msg.senderId);

                    const senderName = senderProfile
                      ? `${senderProfile.firstName || ""} ${senderProfile.lastName || ""}`.trim() || (isMe ? "Moi" : "Membre")
                      : isMe ? "Moi" : "Membre";

                    const senderRole = senderProfile?.role || (isMe ? currentUser.role : "ETUDIANT");

                    const senderInitials = senderProfile?.firstName
                      ? `${senderProfile.firstName[0] || ""}${senderProfile.lastName?.[0] || ""}`.toUpperCase()
                      : isMe
                      ? `${currentUser.firstName?.[0] || "M"}${currentUser.lastName?.[0] || ""}`.toUpperCase()
                      : senderName.slice(0, 2).toUpperCase();

                    return (
                      <div
                        key={msg.id}
                        className={`group relative flex items-start gap-2.5 max-w-[92%] sm:max-w-[78%] ${
                          isMe ? "ml-auto flex-row-reverse" : "mr-auto"
                        }`}
                      >
                        {/* Avatar */}
                        <div
                          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-2xl shrink-0 flex items-center justify-center text-xs font-black text-white shadow-2xs ${
                            isMe
                              ? "bg-gradient-to-br from-turquoise to-teal-dark"
                              : senderRole === "PROF"
                              ? "bg-gradient-to-br from-orange to-amber-600"
                              : senderRole === "ADMIN" || senderRole === "SUPER_ADMIN" || senderRole === "DIRECTION"
                              ? "bg-purple-600"
                              : senderRole === "PARENT"
                              ? "bg-gradient-to-br from-emerald-600 to-teal-700"
                              : "bg-navy/70"
                          }`}
                        >
                          {senderInitials}
                        </div>

                        {/* Bulle de message & Action Supprimer façon Instagram */}
                        <div className={`space-y-1 min-w-0 ${isMe ? "items-end text-right" : "items-start text-left"}`}>
                          <div className={`flex items-center gap-1.5 px-1 ${isMe ? "justify-end" : "justify-start"}`}>
                            <span className="text-[11px] font-black text-navy">{senderName}</span>
                            {getRoleBadge(senderRole)}
                          </div>

                          <div className={`relative group/bubble flex items-center gap-1.5 ${isMe ? "flex-row-reverse" : "flex-row"}`}>
                            {/* Bulle de message */}
                            <div
                              className={`p-3 rounded-2xl text-xs leading-relaxed shadow-2xs text-left ${
                                isMe
                                  ? "bg-teal-dark text-white rounded-tr-xs"
                                  : "bg-white text-navy border border-navy/5 rounded-tl-xs shadow-xs"
                              }`}
                            >
                              <div className="whitespace-pre-wrap break-words">
                                {parseMessageLinks(msg.content).map((token, idx) => {
                                  if (token.type === "link" && token.url) {
                                    const isMediaUrl = /\.(jpe?g|png|webp|gif|svg|mp4|webm|mov|pdf)(\?.*)?$/i.test(token.url);
                                    return (
                                      <a
                                        key={idx}
                                        href={token.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={`inline-flex items-center gap-1 font-bold underline underline-offset-2 break-all transition-colors cursor-pointer ${
                                          isMe
                                            ? "text-cyan-200 hover:text-white"
                                            : "text-teal-dark hover:text-turquoise"
                                        }`}
                                        onClick={(e) => {
                                          if (isMediaUrl) {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            const isImg = /\.(jpe?g|png|webp|gif|svg)(\?.*)?$/i.test(token.url!);
                                            const isVid = /\.(mp4|webm|mov)(\?.*)?$/i.test(token.url!);
                                            const isDoc = /\.pdf(\?.*)?$/i.test(token.url!);
                                            setActiveMediaViewer({
                                              url: token.url!,
                                              type: isImg ? "image" : isVid ? "video" : isDoc ? "pdf" : "other",
                                              fileName: token.content,
                                              senderName: isMe ? "Vous" : senderName,
                                              timestamp: formatMessageTime(msg.createdAt),
                                            });
                                          }
                                        }}
                                      >
                                        <span>{token.content}</span>
                                        {isMediaUrl ? (
                                          <Sparkles className="w-3 h-3 inline-block shrink-0 opacity-90 text-turquoise" />
                                        ) : (
                                          <ExternalLink className="w-3 h-3 inline-block shrink-0 opacity-80" />
                                        )}
                                      </a>
                                    );
                                  }
                                  return <span key={idx}>{token.content}</span>;
                                })}
                              </div>

                              {/* Pièce jointe */}
                              {msg.attachmentUrl && (() => {
                                const url = msg.attachmentUrl;
                                const name = msg.attachmentName || "Fichier";
                                const isImage = /\.(jpe?g|png|webp|gif|svg)(\?.*)?$/i.test(name) || /\.(jpe?g|png|webp|gif|svg)(\?.*)?$/i.test(url);
                                const isVideo = /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(name) || /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(url);
                                const isPdf = /\.pdf(\?.*)?$/i.test(name) || /\.pdf(\?.*)?$/i.test(url);
                                const isAudio = /\.(mp3|wav|m4a|aac|ogg)(\?.*)?$/i.test(name) || /\.(mp3|wav|m4a|aac|ogg)(\?.*)?$/i.test(url);

                                const openInViewer = (e: React.MouseEvent) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setActiveMediaViewer({
                                    url,
                                    type: isImage ? "image" : isVideo ? "video" : isPdf ? "pdf" : isAudio ? "audio" : "other",
                                    fileName: name,
                                    senderName: isMe ? "Vous" : senderName,
                                    timestamp: formatMessageTime(msg.createdAt),
                                  });
                                };

                                return (
                                  <div className="mt-2 pt-2 border-t border-white/20">
                                    {isImage ? (
                                      <button
                                        type="button"
                                        onClick={openInViewer}
                                        className="block group relative overflow-hidden rounded-xl border border-white/20 cursor-pointer text-left w-full"
                                      >
                                        <img
                                          src={url}
                                          alt={name}
                                          className={`max-h-44 sm:max-h-56 rounded-xl object-cover hover:scale-105 transition-transform w-full ${
                                            msg.status === "sending" ? "opacity-75 blur-[0.5px]" : ""
                                          }`}
                                        />
                                        {msg.status === "sending" ? (
                                          <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-white text-[11px] font-bold gap-1.5 backdrop-blur-[1px]">
                                            <Loader2 className="w-5 h-5 text-turquoise animate-spin" />
                                            <span>Envoi en cours...</span>
                                          </div>
                                        ) : (
                                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-bold transition-opacity backdrop-blur-[1px]">
                                            🔍 Voir la photo en grand
                                          </div>
                                        )}
                                      </button>
                                    ) : isVideo ? (
                                      <button
                                        type="button"
                                        onClick={openInViewer}
                                        className={`w-full flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer text-left ${
                                          isMe
                                            ? "bg-white/15 hover:bg-white/25 border-white/20 text-white"
                                            : "bg-navy/5 hover:bg-navy/10 border-navy/10 text-navy"
                                        }`}
                                      >
                                        <div className="w-10 h-10 rounded-xl bg-turquoise/20 text-turquoise flex items-center justify-center shrink-0 shadow-sm">
                                          {msg.status === "sending" ? (
                                            <Loader2 className="w-5 h-5 animate-spin text-turquoise" />
                                          ) : (
                                            <Play className="w-5 h-5 fill-turquoise" />
                                          )}
                                        </div>
                                        <div className="truncate flex-1">
                                          <div className="font-bold text-xs truncate">{name}</div>
                                          <div className="text-[10px] opacity-70">
                                            {msg.status === "sending" ? "Téléversement en cours..." : "🎬 Cliquer pour lire la vidéo"}
                                          </div>
                                        </div>
                                      </button>
                                    ) : isPdf ? (
                                      <button
                                        type="button"
                                        onClick={openInViewer}
                                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                                          isMe
                                            ? "bg-white/15 hover:bg-white/25 text-white border border-white/20"
                                            : "bg-navy/5 hover:bg-navy/10 text-navy border border-navy/10"
                                        }`}
                                      >
                                        {msg.status === "sending" ? (
                                          <Loader2 className="w-4 h-4 shrink-0 animate-spin text-white" />
                                        ) : (
                                          <FileText className="w-4 h-4 shrink-0 text-red-400" />
                                        )}
                                        <span className="truncate max-w-[150px] sm:max-w-[200px]">{name}</span>
                                        <span className="text-[10px] opacity-70 bg-white/20 px-1.5 py-0.5 rounded">PDF</span>
                                      </button>
                                    ) : isAudio ? (
                                      <div className="w-full">
                                        <audio src={url} controls className="w-full max-w-xs h-10 rounded-xl" />
                                      </div>
                                    ) : (
                                      <a
                                        href={url}
                                        download={name}
                                        target="_blank"
                                        rel="noreferrer"
                                        className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                                          isMe
                                            ? "bg-white/15 hover:bg-white/25 text-white"
                                            : "bg-navy/5 hover:bg-navy/10 text-navy"
                                        }`}
                                      >
                                        <FileText className="w-4 h-4 shrink-0" />
                                        <span className="truncate max-w-[150px] sm:max-w-[200px]">{name}</span>
                                        <Download className="w-3.5 h-3.5 shrink-0" />
                                      </a>
                                    )}
                                  </div>
                                );
                              })()}

                              {/* Statut Heure & Envoi -> Envoyé -> Distribué -> Vu (Monotone) */}
                              <div
                                className={`flex items-center gap-1.5 mt-1 text-[10px] ${
                                  isMe ? "justify-end text-white/80" : "justify-start text-navy/40"
                                }`}
                              >
                                <span>{formatMessageTime(msg.createdAt)}</span>
                                {isMe && (
                                  <span className="flex items-center ml-0.5">
                                    {msg.status === "read" || msg.status === "seen" || msg.isSeen ? (
                                      <span
                                        className="inline-flex items-center gap-0.5 text-emerald-300 font-bold"
                                        title="Message lu par le destinataire"
                                      >
                                        <CheckCheck className="w-3.5 h-3.5 text-emerald-300" />
                                        <span>Vu</span>
                                      </span>
                                    ) : msg.status === "delivered" ? (
                                      <span
                                        className="inline-flex items-center gap-0.5 text-white/85 font-medium"
                                        title="Message distribué au destinataire"
                                      >
                                        <CheckCheck className="w-3.5 h-3.5 text-white/70" />
                                        <span>Distribué</span>
                                      </span>
                                    ) : msg.status === "sent" ? (
                                      <span
                                        className="inline-flex items-center gap-0.5 text-white/75 font-medium"
                                        title="Message envoyé au serveur"
                                      >
                                        <Check className="w-3.5 h-3.5 text-white/90" />
                                        <span>Envoyé</span>
                                      </span>
                                    ) : (
                                      <span
                                        className="inline-flex items-center gap-1 text-white/70 font-medium"
                                        title="En cours d'envoi..."
                                      >
                                        <Loader2 className="w-3 h-3 animate-spin text-turquoise" />
                                        <span>Envoi...</span>
                                      </span>
                                    )}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Actions Flottantes (Bouton Emoji + Bouton Supprimer) */}
                            <div
                              className={`flex items-center gap-0.5 transition-all shrink-0 ${
                                isMe ? "flex-row-reverse" : "flex-row"
                              }`}
                            >
                              {/* Bouton Réactions Emojis */}
                              <div className="relative">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveEmojiPickerMessageId((prev) => (prev === msg.id ? null : msg.id));
                                  }}
                                  className={`p-1.5 rounded-xl hover:bg-navy/5 transition-all cursor-pointer ${
                                    activeEmojiPickerMessageId === msg.id
                                      ? "text-teal-dark bg-teal-50 opacity-100"
                                      : "text-navy/40 hover:text-navy opacity-70 sm:opacity-0 group-hover/bubble:opacity-100"
                                  }`}
                                  title="Réagir avec un emoji"
                                >
                                  <Smile className="w-3.5 h-3.5" />
                                </button>

                                {/* Sélecteur Flottant Rapide de 6 Emojis */}
                                {activeEmojiPickerMessageId === msg.id && (
                                  <div
                                    className={`absolute bottom-full mb-1.5 z-40 bg-white/95 backdrop-blur-md border border-navy/10 rounded-full shadow-lg p-1 flex items-center gap-1 animate-in fade-in zoom-in-95 duration-100 ${
                                      isMe ? "right-0" : "left-0"
                                    }`}
                                  >
                                    {QUICK_EMOJIS.map((emoji) => (
                                      <button
                                        key={emoji}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleReaction(msg.id, emoji);
                                        }}
                                        className="w-7 h-7 sm:w-8 sm:h-8 rounded-full hover:bg-navy/5 active:scale-125 transition-all flex items-center justify-center text-sm sm:text-base cursor-pointer"
                                      >
                                        {emoji}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Bouton Supprimer (Unsend ou Modération) */}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => setMessageToDelete(msg)}
                                  className="p-1.5 rounded-xl hover:bg-red-50 text-navy/30 hover:text-red-600 transition-all cursor-pointer opacity-70 sm:opacity-0 group-hover/bubble:opacity-100"
                                  title={isMe ? "Supprimer ce message (Unsend)" : "Modérer ce message (Supprimer)"}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Pilules de Réactions Emojis sous la bulle */}
                          {msg.reactions && msg.reactions.length > 0 && (
                            <div className={`flex flex-wrap items-center gap-1.5 pt-0.5 ${isMe ? "justify-end" : "justify-start"}`}>
                              {msg.reactions.map((r) => (
                                <button
                                  key={r.emoji}
                                  type="button"
                                  onClick={() => handleToggleReaction(msg.id, r.emoji)}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-2xs border ${
                                    r.hasReacted
                                      ? "bg-turquoise/20 text-teal-dark border-turquoise/40 font-black scale-105"
                                      : "bg-white text-navy/70 border-navy/10 hover:bg-navy/5"
                                  }`}
                                  title={r.hasReacted ? "Vous avez réagi (cliquer pour retirer)" : "Cliquer pour réagir"}
                                >
                                  <span>{r.emoji}</span>
                                  <span className="text-[10px] font-extrabold">{r.count}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()}
                <div ref={messagesEndRef} />
              </div>

              {/* Indicateur "En train d'écrire..." ✍️ */}
              {typingUser && (
                <div className="px-4 py-1.5 bg-teal-50/90 border-t border-turquoise/20 flex items-center gap-2 text-xs font-semibold text-teal-dark shrink-0 animate-in fade-in slide-in-from-bottom-1">
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-turquoise animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-turquoise animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-turquoise animate-bounce"></span>
                  </div>
                  <span className="truncate">
                    <strong className="text-navy font-black">{typingUser}</strong> est en train d'écrire...
                  </span>
                </div>
              )}

              {/* Aperçu Pièce Jointe */}
              {attachmentFile && (
                <div className="px-4 py-2 bg-teal-50 border-t border-turquoise/20 flex items-center justify-between gap-3 shrink-0 animate-in fade-in">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {attachmentPreview ? (
                      <img
                        src={attachmentPreview}
                        alt="Preview"
                        className="w-10 h-10 rounded-lg object-cover border border-turquoise/30"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-turquoise/20 text-teal-dark flex items-center justify-center font-bold text-xs">
                        📄
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-navy truncate">
                        {attachmentFile.name}
                      </div>
                      <div className="text-[10px] text-teal-dark font-medium">
                        {(attachmentFile.size / 1024).toFixed(0)} Ko prêt à l'envoi
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setAttachmentFile(null);
                      setAttachmentPreview(null);
                    }}
                    className="p-1 rounded-lg text-navy/40 hover:text-navy cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Barre d'envoi Fixe en bas ou Message Mode Lecture Seule / Supervision */}
              {activeConversation.type === "supervised" && isSupervisionStaff ? (
                <div className="p-3 sm:p-4 border-t border-red-200 bg-red-50/90 shrink-0 z-10 flex items-center gap-3 text-xs text-red-900">
                  <div className="w-9 h-9 rounded-2xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                    <ShieldAlert className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-black text-red-900 text-xs sm:text-sm truncate">
                      Supervision uniquement — Écriture désactivée
                    </div>
                    <div className="text-[10px] sm:text-xs text-red-700/90 truncate">
                      Seuls le professeur et l&apos;élève peuvent échanger dans ce salon encadré. L&apos;administration consulte l&apos;historique en lecture seule.
                    </div>
                  </div>
                </div>
              ) : activeConversation.isReadonlyForMembers ||
                ((activeConversation.type === "announcement" ||
                  (activeConversation.type as string) === "parent_announcements") &&
                  (currentUser.role === "PARENT" || currentUser.role === "ETUDIANT")) ||
                (currentUser.role === "PARENT" &&
                  (activeConversation.type === "class" ||
                    activeConversation.type === "subject_channel")) ? (
                <div className="p-3 sm:p-4 border-t border-navy/5 bg-gradient-to-r from-amber-50/80 via-orange-50/50 to-amber-50/80 shrink-0 z-10 flex items-center justify-between gap-3 text-xs text-amber-950">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-2xl bg-orange text-white flex items-center justify-center text-sm font-black shrink-0 shadow-2xs">
                      📢
                    </div>
                    <div className="min-w-0">
                      <div className="font-black text-navy text-xs sm:text-sm truncate">
                        Canal officiel d&apos;annonces en lecture seule
                      </div>
                      <div className="text-[10px] sm:text-xs text-navy/60 truncate">
                        Réservé aux communications de la direction. Vous pouvez réagir aux messages avec des émojis 👍 ❤️.
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSendMessage} className="p-2.5 sm:p-4 border-t border-navy/10 bg-white shrink-0 z-10">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => setCameraOpen(true)}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-navy/10 text-navy/70 hover:text-navy flex items-center justify-center transition-all cursor-pointer shrink-0"
                    title="Prendre une photo du cahier ou de l'exercice"
                  >
                    <Camera className="w-4 h-4 sm:w-5 sm:h-5 text-orange" />
                  </button>

                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-navy/10 text-navy/70 hover:text-navy flex items-center justify-center transition-all cursor-pointer shrink-0"
                    title="Joindre un document ou un exercice"
                  >
                    <Paperclip className="w-4 h-4 sm:w-5 sm:h-5 text-turquoise" />
                  </button>

                  <input
                    type="text"
                    placeholder="Écrivez votre message..."
                    value={messageText}
                    onChange={handleTypingChange}
                    className="flex-1 px-3.5 sm:px-4 py-2.5 sm:py-3 bg-slate-50 border border-navy/15 hover:bg-white focus:bg-white focus:border-turquoise rounded-2xl text-xs font-medium text-navy placeholder:text-navy/40 outline-none shadow-2xs transition-all"
                  />

                  <button
                    type="submit"
                    disabled={(!messageText.trim() && !attachmentFile) || sendingMessage}
                    className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-r from-teal-dark to-turquoise text-white flex items-center justify-center shadow-md hover:shadow-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
                    title="Envoyer le message"
                  >
                    {sendingMessage ? (
                      <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin text-white" />
                    ) : (
                      <Send className="w-4 h-4 sm:w-5 sm:h-5" />
                    )}
                  </button>
                </div>
              </form>
              )}
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-3">
              {loadingConversations ? (
                <>
                  <Loader2 className="w-8 h-8 animate-spin text-turquoise" />
                  <p className="text-xs font-bold text-navy/60">Chargement de la messagerie...</p>
                </>
              ) : (
                <>
                  <div className="w-16 h-16 rounded-3xl bg-blue-vlight text-teal-dark flex items-center justify-center shadow-2xs">
                    <MessageSquare className="w-8 h-8" />
                  </div>
                  <p className="text-sm font-black text-navy">Sélectionnez une discussion pour échanger</p>
                  <p className="text-xs text-navy/60 max-w-xs">
                    Choisissez une conversation dans la liste de gauche ou démarrez un nouvel échange.
                  </p>
                  <button
                    onClick={() => setActionModalOpen(true)}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-dark to-turquoise text-white font-bold text-xs shadow-sm hover:shadow-md transition-all cursor-pointer mt-1"
                  >
                    + Nouvelle Discussion
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal Scanner Caméra 📸 */}
      <CameraCaptureModal
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={handleCameraCapture}
        title="Scanner ou Photographier votre Cahier"
      />

      {/* MODALE 1 : SUPPRESSION DE MESSAGE FAÇON INSTAGRAM (UNSEND) */}
      {messageToDelete && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl space-y-4 border border-navy/10 text-center animate-in zoom-in-95 my-auto">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto shadow-2xs">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-black text-navy">Supprimer le message ?</h3>
              <p className="text-xs text-navy/60 leading-relaxed">
                Ce message sera définitivement retiré pour <strong>tous les participants</strong> de la discussion.
              </p>
            </div>
            <div className="p-3 bg-blue-vlight/50 rounded-2xl text-left border border-navy/5">
              <p className="text-xs text-navy/80 italic line-clamp-3">"{messageToDelete.content}"</p>
            </div>
            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setMessageToDelete(null)}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5 cursor-pointer transition-colors"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmDeleteMessage}
                disabled={deletingMessage}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {deletingMessage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                <span>Supprimer</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE 2 : SUPPRESSION DE DISCUSSION / SALON */}
      {conversationToDelete && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl space-y-4 border border-navy/10 text-center animate-in zoom-in-95 my-auto">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto shadow-2xs">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-black text-navy">
                {conversationToDelete.type === "direct" ? "Supprimer la discussion ?" : "Supprimer le salon ?"}
              </h3>
              <p className="text-xs text-navy/60 leading-relaxed">
                Cette action supprimera l'intégralité de l'historique des messages et des fichiers pour tous les membres.
              </p>
            </div>
            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConversationToDelete(null)}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5 cursor-pointer transition-colors"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmDeleteConversation}
                disabled={deletingConversation}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {deletingConversation ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                <span>Supprimer</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALE 3 : NOUVEAU SALON DE CLASSE OU MESSAGE DIRECT */}
      {actionModalOpen && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4 sm:space-y-5 border border-navy/10 max-h-[90vh] overflow-y-auto my-auto">
            {/* Header Modale */}
            <div className="flex items-center justify-between border-b border-navy/5 pb-3 sm:pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-turquoise/15 text-teal-dark flex items-center justify-center font-bold">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-navy">Nouvelle Discussion</h3>
                  <p className="text-xs text-navy/50">Choisissez le type d'échange</p>
                </div>
              </div>
              <button
                onClick={() => setActionModalOpen(false)}
                className="p-1.5 rounded-xl text-navy/40 hover:text-navy hover:bg-navy/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Onglets 2-en-1 */}
            <div className="flex bg-blue-vlight/50 p-1 rounded-2xl border border-navy/5">
              {(currentUser.role === "PROF" || currentUser.role === "ADMIN" || currentUser.role === "VIE_SCOLAIRE" || currentUser.role === "DIRECTION" || currentUser.role === "SUPER_ADMIN") && (
                <button
                  type="button"
                  onClick={() => setModalTab("class_room")}
                  className={`flex-1 py-2 sm:py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    modalTab === "class_room"
                      ? "bg-white text-navy font-black shadow-xs"
                      : "text-navy/60 hover:text-navy"
                  }`}
                >
                  <GraduationCap className="w-4 h-4 text-turquoise" />
                  <span>1. Salon de Classe</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setModalTab("direct_message")}
                className={`flex-1 py-2 sm:py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  modalTab === "direct_message"
                    ? "bg-white text-navy font-black shadow-xs"
                    : "text-navy/60 hover:text-navy"
                }`}
              >
                <Mail className="w-4 h-4 text-purple-600" />
                <span>2. Message Direct (1-à-1)</span>
              </button>
            </div>

            {/* ONGLET 1 : SALON DE CLASSE */}
            {modalTab === "class_room" && (
              <form onSubmit={handleCreateClassRoom} className="space-y-3.5 sm:space-y-4">
                <div className="p-3 bg-teal-50/70 rounded-2xl border border-turquoise/20 text-xs text-teal-dark space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-turquoise" />
                    <span>Inscription automatique de la classe</span>
                  </div>
                  <p className="text-[11px] text-navy/70 leading-relaxed">
                    Tous les élèves inscrits dans la classe sélectionnée seront <strong>automatiquement intégrés</strong> au salon et recevront une notification.
                  </p>
                </div>

                {/* 1. Sélecteur de Classe */}
                <div>
                  <label className="block text-xs font-bold text-navy/70 mb-1 flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-navy/60" />
                    <span>1. Choisir la Classe ciblée *</span>
                  </label>
                  <select
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer focus:border-turquoise focus:bg-white"
                    required
                  >
                    {availableClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Type de salon */}
                <div>
                  <label className="block text-xs font-bold text-navy/70 mb-1">
                    2. Type d'Échange
                  </label>
                  <select
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer focus:border-turquoise focus:bg-white"
                  >
                    <option value="subject_channel">📚 Salon de Matière (Questions / Exercices)</option>
                    <option value="announcement">📢 Fil d'Annonces Officielles de la Classe</option>
                  </select>
                </div>

                {/* 3. Sélecteur de Matière */}
                {roomType === "subject_channel" && (
                  <div>
                    <label className="block text-xs font-bold text-navy/70 mb-1 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-turquoise" />
                      <span>3. Matière concernée *</span>
                    </label>
                    <select
                      value={selectedSubjectId}
                      onChange={(e) => setSelectedSubjectId(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-bold text-navy outline-none cursor-pointer focus:border-turquoise focus:bg-white"
                      required
                    >
                      {subjectsForSelectedClass.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* 4. Titre personnalisé optionnel */}
                <div>
                  <label className="block text-xs font-bold text-navy/70 mb-1">
                    Titre du Salon (optionnel)
                  </label>
                  <input
                    type="text"
                    placeholder="Laissez vide pour le titre automatique..."
                    value={customRoomTitle}
                    onChange={(e) => setCustomRoomTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-bold text-navy placeholder:text-navy/40 outline-none focus:border-turquoise focus:bg-white"
                  />
                </div>

                {/* 5. Message d'accueil */}
                <div>
                  <label className="block text-xs font-bold text-navy/70 mb-1">
                    Premier Message / Consignes aux élèves (optionnel)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="ex: Bonjour à tous, posez ici toutes vos questions..."
                    value={initialRoomMessage}
                    onChange={(e) => setInitialRoomMessage(e.target.value)}
                    className="w-full px-3.5 py-2 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-medium text-navy placeholder:text-navy/40 outline-none focus:border-turquoise focus:bg-white"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setActionModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5 cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={creatingRoom || !selectedClassId}
                    className="px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-dark to-turquoise text-white text-xs font-black shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer flex items-center gap-2"
                  >
                    {creatingRoom ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    <span>Créer le salon</span>
                  </button>
                </div>
              </form>
            )}

            {/* ONGLET 2 : DISCUSSION PRIVÉE DIRECTE */}
            {modalTab === "direct_message" && (
              <div className="space-y-3.5 sm:space-y-4">
                {currentUser.role === "PARENT" ? (
                  <div className="p-3.5 bg-gradient-to-br from-emerald-500/10 via-teal-500/10 to-turquoise/10 rounded-2xl border border-emerald-200/60 text-xs text-emerald-950 space-y-2">
                    <div className="font-bold flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-emerald-900">
                        <Users className="w-4 h-4 text-emerald-600" />
                        <span>Espace d&apos;échange Parent &amp; Équipe Éducative</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-emerald-900/80 leading-relaxed">
                      Contactez directement l&apos;administration ou les professeurs attitrés de vos enfants sans avoir à chercher.
                    </p>

                    {/* Raccourci 1-Clic Administration */}
                    <div className="pt-2 border-t border-emerald-200/50 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-2xs">
                          🏛️
                        </div>
                        <div>
                          <div className="text-xs font-bold text-navy">Direction &amp; Administration Scolaire</div>
                          <div className="text-[10px] text-navy/50">Pour toute question générale ou administrative</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!!startingDirectChat}
                        onClick={() => {
                          const adminConv = conversations.find(
                            (c) =>
                              c.type === "direct" &&
                              (c.title?.toLowerCase().includes("direction") ||
                                c.title?.toLowerCase().includes("administration") ||
                                c.participants?.some((p) => p.role === "ADMIN" || p.role === "VIE_SCOLAIRE" || p.role === "DIRECTION" || p.role === "SUPER_ADMIN"))
                          );
                          if (adminConv) {
                            handleSelectConversation(adminConv.id);
                            setActionModalOpen(false);
                            return;
                          }
                          const adminUser = directoryUsers.find((u: any) => u.role === "ADMIN" || u.role === "VIE_SCOLAIRE" || u.role === "DIRECTION" || u.role === "SUPER_ADMIN");
                          if (adminUser) {
                            handleStartDirectChat(adminUser.id);
                          }
                        }}
                        className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                      >
                        {startingDirectChat ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Ouverture...</span>
                          </>
                        ) : (
                          <>
                            <Mail className="w-3.5 h-3.5" />
                            <span>Écrire</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 text-xs text-purple-900 space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <UserPlus className="w-4 h-4 text-purple-600" />
                      <span>Discussions directes 1-à-1 sécurisées</span>
                    </div>
                    <p className="text-[11px] text-purple-800/80 leading-relaxed">
                      Échangez en privé entre professeurs, avec l&apos;administration ou avec un élève en particulier.
                    </p>
                  </div>
                )}

                {/* Recherche dans l'annuaire */}
                <div className="relative">
                  <Search className="w-4 h-4 text-navy/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Rechercher par prénom, nom ou matière..."
                    value={directorySearch}
                    onChange={(e) => setDirectorySearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-blue-vlight/50 border border-navy/10 rounded-xl text-xs font-medium text-navy placeholder:text-navy/40 focus:border-purple-500 outline-none"
                  />
                </div>

                {/* Filtres par Rôle */}
                {currentUser.role === "PARENT" ? (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                    <button
                      onClick={() => setDirectoryRoleFilter("child_teachers")}
                      className={`px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer shrink-0 transition-all ${
                        directoryRoleFilter === "child_teachers"
                          ? "bg-emerald-700 text-white shadow-sm"
                          : "bg-blue-vlight text-navy/60 hover:bg-navy/5"
                      }`}
                    >
                      ⭐ Professeurs de vos enfants
                    </button>
                    <button
                      onClick={() => setDirectoryRoleFilter("admin")}
                      className={`px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer shrink-0 transition-all ${
                        directoryRoleFilter === "admin"
                          ? "bg-purple-600 text-white shadow-sm"
                          : "bg-blue-vlight text-navy/60 hover:bg-navy/5"
                      }`}
                    >
                      🏛️ Administration
                    </button>
                    <button
                      onClick={() => setDirectoryRoleFilter("prof")}
                      className={`px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer shrink-0 transition-all ${
                        directoryRoleFilter === "prof"
                          ? "bg-teal-dark text-white shadow-sm"
                          : "bg-blue-vlight text-navy/60 hover:bg-navy/5"
                      }`}
                    >
                      🧑‍🏫 Tous les Professeurs
                    </button>
                    <button
                      onClick={() => setDirectoryRoleFilter("all")}
                      className={`px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer shrink-0 transition-all ${
                        directoryRoleFilter === "all"
                          ? "bg-navy text-white shadow-sm"
                          : "bg-blue-vlight text-navy/60 hover:bg-navy/5"
                      }`}
                    >
                      Tous les contacts
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                    <button
                      onClick={() => setDirectoryRoleFilter("all")}
                      className={`px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer shrink-0 ${
                        directoryRoleFilter === "all"
                          ? "bg-purple-600 text-white"
                          : "bg-blue-vlight text-navy/60 hover:bg-navy/5"
                      }`}
                    >
                      Tous
                    </button>
                    <button
                      onClick={() => setDirectoryRoleFilter("prof")}
                      className={`px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer shrink-0 ${
                        directoryRoleFilter === "prof"
                          ? "bg-purple-600 text-white"
                          : "bg-blue-vlight text-navy/60 hover:bg-navy/5"
                      }`}
                    >
                      🧑‍🏫 Professeurs
                    </button>
                    <button
                      onClick={() => setDirectoryRoleFilter("admin")}
                      className={`px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer shrink-0 ${
                        directoryRoleFilter === "admin"
                          ? "bg-purple-600 text-white"
                          : "bg-blue-vlight text-navy/60 hover:bg-navy/5"
                      }`}
                    >
                      🛡️ Administration
                    </button>
                    <button
                      onClick={() => setDirectoryRoleFilter("etudiant")}
                      className={`px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer shrink-0 ${
                        directoryRoleFilter === "etudiant"
                          ? "bg-purple-600 text-white"
                          : "bg-blue-vlight text-navy/60 hover:bg-navy/5"
                      }`}
                    >
                      🎒 Élèves
                    </button>
                  </div>
                )}

                {/* Liste des Utilisateurs */}
                <div className="max-h-56 sm:max-h-64 overflow-y-auto divide-y divide-navy/5 border border-navy/5 rounded-2xl overscroll-contain">
                  {loadingDirectory ? (
                    <div className="p-8 text-center text-navy/40">
                      <Loader2 className="w-5 h-5 animate-spin mx-auto text-purple-600" />
                    </div>
                  ) : filteredDirectory.length === 0 ? (
                    <div className="p-8 text-center text-xs text-navy/40">
                      Aucun membre trouvé dans cette catégorie.
                    </div>
                  ) : (
                    filteredDirectory.map((userItem: any) => (
                      <div
                        key={userItem.id}
                        onClick={() => handleStartDirectChat(userItem.id)}
                        className={`p-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          userItem.isChildTeacher
                            ? "bg-emerald-50/40 hover:bg-emerald-50/80"
                            : "hover:bg-purple-50/50"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl font-black text-xs flex items-center justify-center shrink-0 shadow-2xs ${
                            userItem.isChildTeacher
                              ? "bg-gradient-to-br from-emerald-600 to-teal-700 text-white"
                              : "bg-gradient-to-br from-purple-600 to-indigo-600 text-white"
                          }`}>
                            {userItem.firstName?.[0]?.toUpperCase()}
                            {userItem.lastName?.[0]?.toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-navy truncate flex items-center gap-1.5 flex-wrap">
                              <span>{userItem.firstName} {userItem.lastName}</span>
                              {userItem.isChildTeacher && (
                                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-black px-2 py-0.5 rounded-full shrink-0">
                                  ⭐ Enseignant de {userItem.childName || "votre enfant"}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-navy/50 flex items-center gap-1 truncate">
                              {getRoleBadge(userItem.role)}
                              {userItem.className && (
                                <span className="truncate text-teal-dark font-medium">• {userItem.className}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          disabled={startingDirectChat === userItem.id}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1 ${
                            userItem.isChildTeacher
                              ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                              : "bg-purple-100 text-purple-700 hover:bg-purple-600 hover:text-white"
                          }`}
                        >
                          {startingDirectChat === userItem.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Mail className="w-3.5 h-3.5" />
                          )}
                          <span>Discuter</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODALE 4 : ALERTE DE MODÉRATION & SÉCURITÉ 🛡️ */}
      {moderationAlert && (
        <div className="fixed inset-0 md:left-72 z-50 bg-navy/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl space-y-4 border border-navy/10 text-center animate-in zoom-in-95 my-auto">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto shadow-2xs border border-amber-200">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-black text-navy">Message non conforme</h3>
              <p className="text-xs text-navy/70 leading-relaxed">
                {moderationAlert.message}
              </p>
              {moderationAlert.label && (
                <div className="inline-block px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                  Motif détecté : {moderationAlert.label}
                </div>
              )}
            </div>
            <div className="p-3 bg-blue-vlight/50 rounded-2xl text-xs text-navy/60 text-left border border-navy/5">
              <p className="font-bold text-navy">Charte de vie scolaire :</p>
              <p className="text-[11px] mt-0.5 text-navy/70 leading-relaxed">
                Les insultes, menaces, vulgarités ou propos inappropriés sont strictement interdits sur la plateforme éducative.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModerationAlert(null)}
              className="w-full py-2.5 rounded-xl bg-navy text-white text-xs font-bold shadow-md hover:bg-navy/90 cursor-pointer transition-colors"
            >
              J&apos;ai compris
            </button>
          </div>
        </div>
      )}

      {/* VISIONNEUSE MEDIA IN-APP (Photos, Vidéos, Documents sans quitter la plateforme) */}
      {/* Modale d'ouverture d'un canal encadré (Élève mineur + Enseignant + Administration) */}
      {supervisedModalOpen && (
        <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-red-200 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-navy">Canal Encadré (Mineur)</h3>
                  <p className="text-[11px] text-navy/60">Élève + Enseignant + Admin + Parent</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSupervisedModalOpen(false)}
                className="p-1.5 rounded-lg text-navy/40 hover:text-navy cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!supStudentId || !supTeacherId) return;
                setCreatingSupervised(true);
                const res = await createSupervisedConversationAction({
                  studentId: supStudentId,
                  teacherId: supTeacherId,
                  subject: supSubject,
                });
                setCreatingSupervised(false);
                if (res.success && res.data) {
                  setSupervisedConvs((prev) => [res.data!, ...prev.filter((c) => c.id !== res.data!.id)]);
                  setConversations((prev) => [res.data!, ...prev.filter((c) => c.id !== res.data!.id)]);
                  setSupervisedModalOpen(false);
                  setSupSubject("");
                  handleSelectConversation(res.data.id);
                } else {
                  alert(res.error || "Erreur lors de la création du canal encadré.");
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1">Élève</label>
                <select
                  required
                  value={supStudentId}
                  onChange={(e) => setSupStudentId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
                >
                  <option value="">Choisir un élève...</option>
                  {directoryUsers
                    .filter((u: any) => u.role === "ETUDIANT")
                    .map((u: any) => (
                      <option key={u.id} value={u.id}>
                        {u.firstName} {u.lastName}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1">Enseignant</label>
                <select
                  required
                  value={supTeacherId}
                  onChange={(e) => setSupTeacherId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs font-bold text-navy"
                >
                  <option value="">Choisir un enseignant...</option>
                  {directoryUsers
                    .filter((u: any) => u.role === "PROF")
                    .map((u: any) => (
                      <option key={u.id} value={u.id}>
                        {u.firstName} {u.lastName}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-navy uppercase mb-1">Objet (optionnel)</label>
                <input
                  type="text"
                  value={supSubject}
                  onChange={(e) => setSupSubject(e.target.value)}
                  placeholder="Ex : Question devoir Maths..."
                  className="w-full px-3 py-2.5 bg-slate-50 border border-navy/15 rounded-xl text-xs text-navy"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSupervisedModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-navy/60 hover:bg-navy/5 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creatingSupervised}
                  className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {creatingSupervised ? "Création..." : "Ouvrir le canal encadré"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ChatMediaViewerModal
        media={activeMediaViewer}
        onClose={() => setActiveMediaViewer(null)}
      />
    </div>
  );
}
