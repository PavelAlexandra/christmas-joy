import { StatusPoints } from './StatusPoints';

export class UserStatus {
    userName: string;
    christmasStatus: string;
    points: number;
    noOfComments: number;
    id: number;

    /**
     * Next status and progress towards it, or null when the status is the top one
     * (magus) or isn't recognised.
     */
    public static nextStatusData(christmasStatus: string, points: number): { Status: string; Percentage: number } | null {
        const status = (christmasStatus || '').toLowerCase();
        const tiers = StatusPoints.tiers;
        const index = tiers.findIndex(t => t.Names.includes(status));
        if (index === -1 || index === tiers.length - 1) {
            return null;
        }

        const next = tiers[index + 1];
        // name the next tier from the same ladder as the current status when we can tell
        const useOlderLadder = StatusPoints.olderLadderOnly.includes(status);
        const nextName = useOlderLadder && next.Names.length > 1 ? next.Names[1] : next.Names[0];

        return {
            Status: nextName,
            Percentage: Math.max(0, Math.min(100, Math.round(((points || 0) * 100) / next.Points)))
        };
    }

    public static isTopStatus(christmasStatus: string): boolean {
        const tiers = StatusPoints.tiers;
        return tiers[tiers.length - 1].Names.includes((christmasStatus || '').toLowerCase());
    }
}
