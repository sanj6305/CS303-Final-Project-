
"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import styled from "styled-components";
import { Song } from "@/app/interfaces/Song";


// how swr fetches: call the url, throw if it failed, return the json
const fetcher = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) {
        throw new Error("Search failed");
    }
    return res.json();
};

//dummy styking to show search
const SearchInput = styled.input`
    width: 100%;
    padding: 12px 16px;
    font-size: 16px;
    border: 2px solid #2f3e46;
    border-radius: 8px;
    background-color: #ffffff;
    color: #2f3e46;
`;

export default function SongSearch({ onSelect }: { onSelect?: (song: Song) => void }) {
    const [q, setQ] = useState(""); // what's typed right now
    const [searchText, setSearchText] = useState(""); // what we actually search for
    const [loadingLyrics, setLoadingLyrics] = useState(false);
    const [lyricsError, setLyricsError] = useState("");

    // copy q into searchText 300ms after the user stops typing
    useEffect(() => {
        const timer = setTimeout(() => setSearchText(q.trim()), 300);
        return () => clearTimeout(timer);
    }, [q]);

    // null means "don't fetch", so short searches never hit the api
    const url = searchText.length >= 2 ? `/api/songSearch?q=${encodeURIComponent(searchText)}` : null;
    const { data, error, isLoading } = useSWR<Song[]>(url, fetcher);

    // when a result is clicked, get that song with its lyrics, then hand it to the parent
    async function handleClick(picked: Song) {
        setLoadingLyrics(true);
        setLyricsError("");
        try {
            const res = await fetch(`/api/songLyrics?id=${picked.id}`);
            if (!res.ok) {
                throw new Error();
            }
            const fullSong: Song = await res.json();
            onSelect?.(fullSong);
        } catch {
            setLyricsError("Could not load the lyrics");
        } finally {
            setLoadingLyrics(false);
        }
    }

    return (
        <section>
            <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a song or artist" />

            {isLoading && <p>Searching...</p>}
            {error && <p>Something went wrong</p>}
            {data && data.length === 0 && <p>No songs found</p>}
            {loadingLyrics && <p>Loading lyrics...</p>}
            {lyricsError && <p>{lyricsError}</p>}

            <ul>
                {url &&
                    data?.map((song) => (
                        <li key={song.id}>
                            <button type="button" onClick={() => handleClick(song)}>
                                {song.title} by {song.artist} {song.synced && <span>(synced)</span>}
                            </button>
                        </li>
                    ))}
            </ul>
        </section>
    );
}