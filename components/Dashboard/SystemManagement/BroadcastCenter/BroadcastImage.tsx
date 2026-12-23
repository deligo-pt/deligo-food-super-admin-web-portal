"use client";

import { useTranslation } from "@/hooks/use-translation";
import { uploadImagesReq } from "@/services/upload/upload.service";
import { ImageIcon, Loader2, RefreshCwIcon, XIcon } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { toast } from "sonner";

const MAX_FILE_SIZE_MB = 5;
const ACCEPTED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

interface IProps {
    /** Uploaded image link, or "" for none. Sent to the broadcast as `imageUrl`. */
    imageUrl: string;
    setImageUrl: (url: string) => void;
}

/**
 * Optional picture for a broadcast. The broadcast request takes a link, not a
 * file (`imageUrl`, accepted by the server 23 Dec 2026; a file there is
 * refused), so the picture goes through `POST /uploads` first.
 */
export default function BroadcastImage({ imageUrl, setImageUrl }: IProps) {
    const { t } = useTranslation();
    const inputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);

    const onPick = async (file?: File) => {
        if (!file) return;
        if (!ACCEPTED_TYPES.includes(file.type)) {
            toast.error(t("broadcast_image_type"));
            return;
        }
        if (file.size / (1024 * 1024) > MAX_FILE_SIZE_MB) {
            toast.error(t("broadcast_image_too_large"));
            return;
        }
        setIsUploading(true);
        const result = await uploadImagesReq([file]);
        setIsUploading(false);
        if (!result.success || !result.data?.length) {
            toast.error(result.message || t("broadcast_image_upload_failed"));
            return;
        }
        setImageUrl(result.data[0]);
    };

    return (
        <div className="mt-5">
            <p className="mb-2 text-sm font-medium text-gray-700">
                {t("broadcast_image")}{" "}
                <span className="font-normal text-gray-400">({t("optional")})</span>
            </p>

            <input
                ref={inputRef}
                type="file"
                accept={ACCEPTED_TYPES.join(",")}
                className="hidden"
                onChange={(e) => {
                    void onPick(e.target.files?.[0]);
                    e.target.value = ""; // picking the same file again still fires
                }}
            />

            {imageUrl ? (
                <div className="flex items-center gap-4 rounded-xl border border-gray-200 p-3">
                    <Image
                        src={imageUrl}
                        alt={t("broadcast_image")}
                        width={120}
                        height={80}
                        className="h-20 w-32 rounded-lg object-cover"
                    />
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => inputRef.current?.click()}
                            disabled={isUploading}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                            {isUploading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <RefreshCwIcon className="h-4 w-4" />
                            )}
                            {t("replace")}
                        </button>
                        <button
                            type="button"
                            onClick={() => setImageUrl("")}
                            disabled={isUploading}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                            <XIcon className="h-4 w-4" />
                            {t("remove")}
                        </button>
                    </div>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    disabled={isUploading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-200 px-4 py-6 text-sm font-medium text-gray-500 transition-colors hover:border-[#DC3173]/40 hover:text-[#DC3173] disabled:opacity-60"
                >
                    {isUploading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                        <ImageIcon className="h-5 w-5" />
                    )}
                    {isUploading ? t("broadcast_image_uploading") : t("broadcast_image_add")}
                </button>
            )}
            <p className="mt-1.5 text-xs text-gray-400">{t("broadcast_image_hint")}</p>
        </div>
    );
}
