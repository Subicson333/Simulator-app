import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { candidatesAPI } from "../api";
import { Candidate } from "../types";

interface CandidatesContextType {
  candidates: Candidate[];
  loading: boolean;
  error: string;
  fetchCandidates: () => Promise<void>;
  updateCandidate: (updatedCandidate: Candidate) => void;
  addCandidate: (candidate: Candidate) => void;
  getCandidateById: (id: string) => Candidate | undefined;
  moveCandidateToStage: (candidateId: string, newStatus: "Draft" | "Applicant" | "Interview" | "Hired", stage?: string) => Promise<void>;
  markCandidateAsHired: (candidateId: string) => Promise<void>;
}

const CandidatesContext = createContext<CandidatesContextType | undefined>(undefined);

export const useCandidates = () => {
  const context = useContext(CandidatesContext);
  if (!context) {
    throw new Error("useCandidates must be used within a CandidatesProvider");
  }
  return context;
};

interface CandidatesProviderProps {
  children: ReactNode;
}

export const CandidatesProvider: React.FC<CandidatesProviderProps> = ({ children }) => {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchCandidates = async () => {
    try {
      setLoading(true);
      const response = await candidatesAPI.getAll();
      setCandidates(response.data);
      setError("");
    } catch (err: any) {
      setError("Failed to load candidates");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCandidates();
  }, []);

  // Update a candidate in the local state (instant UI update)
  const updateCandidate = (updatedCandidate: Candidate) => {
    setCandidates((prevCandidates) =>
      prevCandidates.map((c) => (c.id === updatedCandidate.id ? updatedCandidate : c))
    );
    
    // Persist to backend asynchronously (don't wait for response)
    candidatesAPI.update(updatedCandidate.id, updatedCandidate).catch((err) => {
      console.error("Failed to sync candidate update to backend:", err);
    });
  };

  // Add a new candidate
  const addCandidate = (candidate: Candidate) => {
    setCandidates((prevCandidates) => [...prevCandidates, candidate]);
  };

  // Get a specific candidate by ID
  const getCandidateById = (id: string): Candidate | undefined => {
    return candidates.find((c) => c.id === id);
  };

  // Move candidate to a new stage
  const moveCandidateToStage = async (
    candidateId: string,
    newStatus: "Draft" | "Applicant" | "Interview" | "Hired",
    stage?: string
  ) => {
    try {
      setError("");
      
      // Get the current candidate from live state
      const candidate = getCandidateById(candidateId);
      if (!candidate) {
        throw new Error("Candidate not found");
      }

      // Update API
      const response = await candidatesAPI.update(candidateId, { 
        status: newStatus,
        stage: stage 
      });

      // Update local state with response
      updateCandidate(response.data.candidate);
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Failed to update candidate";
      setError(errorMsg);
      console.error(err);
      throw err;
    }
  };

  // Mark candidate as hired (triggers webhook with live data)
  const markCandidateAsHired = async (candidateId: string) => {
    try {
      setError("");
      
      // Get the current candidate from live state
      const candidate = getCandidateById(candidateId);
      if (!candidate) {
        throw new Error("Candidate not found");
      }

      // Call the hire endpoint with the LIVE candidate data
      const response = await candidatesAPI.markAsHired(candidateId);

      // Update local state
      updateCandidate(response.data.candidate);
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Failed to mark candidate as hired";
      setError(errorMsg);
      console.error(err);
      throw err;
    }
  };

  const value: CandidatesContextType = {
    candidates,
    loading,
    error,
    fetchCandidates,
    updateCandidate,
    addCandidate,
    getCandidateById,
    moveCandidateToStage,
    markCandidateAsHired,
  };

  return (
    <CandidatesContext.Provider value={value}>
      {children}
    </CandidatesContext.Provider>
  );
};
