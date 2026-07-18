import { NotificationSettingsClient } from "./NotificationSettingsClient";
import { AuthBoundary } from "@/components/AuthBoundary";
export default function NotificationSettingsPage() { return <AuthBoundary><NotificationSettingsClient/></AuthBoundary>; }
