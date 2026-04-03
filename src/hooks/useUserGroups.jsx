// src/hooks/useUserGroups.jsx
import { useState, useEffect } from "react";
import { fetchUserGroups } from "../components/forum/Api/forumapi";

export const useUserGroups = (userEmail) => {
  const [groups, setGroups] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!userEmail) return;

    const loadGroups = async () => {
      setIsLoading(true);
      try {
        const userGroups = await fetchUserGroups(userEmail);
        setGroups(userGroups);
      } catch (err) {
        console.error("Failed to fetch groups:", err);
      } finally {
        setIsLoading(false);
      }
    };

    loadGroups();
  }, [userEmail]);

  return { groups, isLoading };
};