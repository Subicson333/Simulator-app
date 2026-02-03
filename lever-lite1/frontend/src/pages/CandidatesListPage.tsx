import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { candidatesAPI } from "../api";
import { Candidate } from "../types";
import { AddCandidateModal } from "../components/AddCandidateModal";
import { ViewCandidateModal } from "../components/ViewCandidateModal";
import { HiredStartDateModal } from "../components/HiredStartDateModal";
import { SyncStatusBadge } from "../components/SyncStatusBadge";
import { useCandidates } from "../context/CandidatesContext";

type MainTabType = "Lead" | "Applicant" | "Interview";
type InterviewSubStageType = "All Interview" | "Offer" | "Background Check" | "Hired";

interface JobCategory {
  name: string;
  count: number;
  expanded: boolean;
  jobs?: { name: string; count: number; selected: boolean }[];
}

export const CandidatesListPage: React.FC = () => {
  const navigate = useNavigate();
  
  // Use centralized candidates context
  const { 
    candidates, 
    loading, 
    error: contextError,
    updateCandidate,
    addCandidate,
    getCandidateById,
    moveCandidateToStage,
    markCandidateAsHired
  } = useCandidates();

  const [error, setError] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedViewCandidate, setSelectedViewCandidate] = useState<Candidate | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<MainTabType>("Lead");
  const [interviewSubStage, setInterviewSubStage] = useState<InterviewSubStageType>("All Interview");
  const [selectedCandidates, setSelectedCandidates] = useState<Set<string>>(new Set());
  const [jobCategories, setJobCategories] = useState<JobCategory[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showStartDateModal, setShowStartDateModal] = useState(false);
  const [selectedCandidateForHire, setSelectedCandidateForHire] = useState<Candidate | null>(null);
  const [syncStatuses, setSyncStatuses] = useState<Map<string, any>>(new Map());
  const [syncPolling, setSyncPolling] = useState<Map<string, NodeJS.Timeout>>(new Map());
  const [bgvStatuses, setBgvStatuses] = useState<Map<string, any>>(new Map());
  const [movingToBgv, setMovingToBgv] = useState<Set<string>>(new Set());
  const [autoHiredCandidates, setAutoHiredCandidates] = useState<Set<string>>(() => {
    // Load persisted auto-hired candidates from localStorage to prevent re-triggering on refresh
    const stored = localStorage.getItem('lever-lite-auto-hired-candidates');
    return stored ? new Set(JSON.parse(stored)) : new Set();
  });
  const [autoHiringInProgress, setAutoHiringInProgress] = useState<Set<string>>(new Set());

  // Sync context error to local error
  useEffect(() => {
    if (contextError) {
      setError(contextError);
    }
  }, [contextError]);

  // Fetch BGV status for Interview tab candidates
  useEffect(() => {
    const fetchBgvStatuses = async () => {
      if (activeTab === "Interview" && candidates.length > 0) {
        const interviewCandidates = candidates.filter(c => c.status === "Interview");
        
        for (const candidate of interviewCandidates) {
          try {
            const response = await candidatesAPI.getBgvStatus(candidate.id);
            setBgvStatuses(prev => new Map(prev).set(candidate.id, response.data));
          } catch (error) {
            console.log(`No BGV status found for ${candidate.id}, defaulting to PENDING`);
            setBgvStatuses(prev => new Map(prev).set(candidate.id, { bgvStatus: "PENDING" }));
          }
        }
      }
    };

    fetchBgvStatuses();
    
    // Poll BGV status every 5 seconds to detect changes from Verify App
    const pollInterval = setInterval(fetchBgvStatuses, 5000);
    return () => clearInterval(pollInterval);
  }, [activeTab, candidates]);

  // Persist auto-hired candidates to localStorage
  useEffect(() => {
    localStorage.setItem('lever-lite-auto-hired-candidates', JSON.stringify(Array.from(autoHiredCandidates)));
  }, [autoHiredCandidates]);

  // AUTO-TRIGGER HIRING: When BGV status becomes COMPLETED_CLEAR
  // Fully automated - no modal interaction required
  useEffect(() => {
    if (activeTab !== "Interview") return;
    
    const interviewCandidates = candidates.filter(c => c.status === "Interview");
    
    for (const candidate of interviewCandidates) {
      const bgvData = bgvStatuses.get(candidate.id);
      const bgvStatus = bgvData?.bgvStatus;
      
      // Auto-trigger hiring only if:
      // 1. BGV status is COMPLETED_CLEAR
      // 2. Candidate hasn't been auto-hired already (persisted across refresh)
      // 3. Candidate is still in Interview status
      // 4. Auto-hiring is not already in progress for this candidate
      if (
        bgvStatus === "COMPLETED_CLEAR" &&
        !autoHiredCandidates.has(candidate.id) &&
        !autoHiringInProgress.has(candidate.id) &&
        candidate.status === "Interview"
      ) {
        console.log(`🎯 AUTO-HIRING TRIGGERED for ${candidate.firstName} ${candidate.lastName} (BGV: COMPLETED_CLEAR)`);
        
        // Mark as in-progress to prevent duplicate concurrent triggers
        setAutoHiringInProgress(prev => new Set(prev).add(candidate.id));
        
        // Execute automatic hiring flow
        (async () => {
          try {
            // Generate automatic start date (2 weeks from now)
            const startDate = new Date();
            startDate.setDate(startDate.getDate() + 14);
            const formattedStartDate = startDate.toISOString().split('T')[0];
            
            console.log(`   📅 Setting start date: ${formattedStartDate}`);
            
            // Step 1: Confirm start date
            await candidatesAPI.confirmStartDate(candidate.id, formattedStartDate);
            
            console.log(`   ✅ Start date confirmed`);
            
            // Step 2: Mark as hired (triggers Jira sync)
            const response = await candidatesAPI.markAsHired(candidate.id);
            updateCandidate(response.data.candidate);
            
            console.log(`   ✅ Candidate marked as hired, Jira sync initiated`);
            
            // Step 3: Start polling for sync status
            const newSyncStatuses = new Map(syncStatuses);
            newSyncStatuses.set(candidate.id, { syncing: true });
            setSyncStatuses(newSyncStatuses);
            
            // Poll sync status every 2 seconds
            const interval = setInterval(async () => {
              try {
                const syncResponse = await candidatesAPI.getSyncStatus(candidate.id);
                setSyncStatuses(prev => {
                  const updated = new Map(prev);
                  updated.set(candidate.id, syncResponse.data);
                  return updated;
                });
                
                // Stop polling when fully synced
                if (
                  syncResponse.data.syncStatus?.mappingAppSync?.synced &&
                  syncResponse.data.syncStatus?.jiraSync?.synced
                ) {
                  console.log(`   🎉 ${candidate.firstName} ${candidate.lastName} fully synced to Jira`);
                  clearInterval(interval);
                  setSyncPolling(prev => {
                    const updated = new Map(prev);
                    updated.delete(candidate.id);
                    return updated;
                  });
                }
              } catch (err) {
                console.error("Error polling sync status:", err);
              }
            }, 2000);
            
            setSyncPolling(prev => {
              const updated = new Map(prev);
              updated.set(candidate.id, interval);
              return updated;
            });
            
            // Mark as successfully auto-hired (persisted)
            setAutoHiredCandidates(prev => new Set(prev).add(candidate.id));
            
            console.log(`   🎉 AUTO-HIRING COMPLETE for ${candidate.firstName} ${candidate.lastName}`);
            
          } catch (err: any) {
            console.error(`   ❌ AUTO-HIRING FAILED for ${candidate.firstName} ${candidate.lastName}:`, err);
            setError(err.response?.data?.error || err.response?.data?.message || "Auto-hiring failed");
          } finally {
            // Remove from in-progress regardless of outcome
            setAutoHiringInProgress(prev => {
              const updated = new Set(prev);
              updated.delete(candidate.id);
              return updated;
            });
          }
        })();
      }
    }
  }, [bgvStatuses, candidates, activeTab, autoHiredCandidates, autoHiringInProgress, syncStatuses, updateCandidate]);

  const updateJobCategories = useCallback(() => {
    // Create a mapping of categories to their job titles
    const categoryMapping: { [key: string]: string[] } = {
      "Engineering": [
        "Senior Software Engineer",
        "Full Stack Developer",
        "Backend Developer",
        "Senior Frontend Engineer",
        "Staff Engineer",
        "Technical Lead",
        "QA Engineer",
      ],
      "Data Science": [
        "Data Scientist",
        "Machine Learning Engineer",
      ],
      "Infrastructure": [
        "DevOps Engineer",
        "Cloud Architect",
        "Site Reliability Engineer",
        "Database Administrator",
        "Security Engineer",
      ],
      "Design": [
        "UX Designer",
      ],
      "Product & Management": [
        "Product Manager",
        "Business Analyst",
        "Marketing Manager",
        "HR Manager",
      ],
      "Solutions": [
        "Solutions Architect",
      ],
    };

    // Count candidates for each job title
    const jobTitleCounts: { [key: string]: number } = {};
    candidates.forEach(candidate => {
      jobTitleCounts[candidate.jobTitle] = (jobTitleCounts[candidate.jobTitle] || 0) + 1;
    });

    // Use functional update to access previous state without causing dependency cycle
    setJobCategories(prevCategories => {
      const updatedCategories = Object.entries(categoryMapping).map(([categoryName, jobTitles]) => {
        const jobs = jobTitles
          .filter(jobTitle => jobTitleCounts[jobTitle] > 0) // Only include jobs that have candidates
          .map(jobTitle => ({
            name: jobTitle,
            count: jobTitleCounts[jobTitle] || 0,
            selected: prevCategories.find(cat => cat.name === categoryName)?.jobs?.find(j => j.name === jobTitle)?.selected || false,
          }));

        const totalCount = jobs.reduce((sum, job) => sum + job.count, 0);

        return {
          name: categoryName,
          count: totalCount,
          expanded: prevCategories.find(cat => cat.name === categoryName)?.expanded ?? (categoryName === "Engineering"),
          jobs,
        };
      }).filter(cat => cat.count > 0); // Only include categories with candidates

      return updatedCategories;
    });
  }, [candidates]);

  // Update job categories when candidates change
  useEffect(() => {
    if (candidates.length > 0) {
      updateJobCategories();
    }
  }, [candidates, updateJobCategories]);

  const handleAddCandidate = async (
    candidateData: Omit<Candidate, "id" | "status">
  ) => {
    try {
      setIsSubmitting(true);
      setError("");
      const response = await candidatesAPI.create(candidateData);
      addCandidate(response.data.candidate);
      setIsAddModalOpen(false);
    } catch (err: any) {
      setError("Failed to create candidate");
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMoveCandidate = async (
    candidateId: string,
    newStatus: "Applicant" | "Interview" | "Hired"
  ) => {
    try {
      setError("");
      await moveCandidateToStage(candidateId, newStatus);
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Failed to update candidate";
      setError(errorMsg);
      console.error(err);
    }
  };

  // Move candidate to Background Verification App
  const handleMoveToBgv = async (candidateId: string) => {
    const candidate = getCandidateById(candidateId);
    if (!candidate) return;

    // Prevent duplicate moves
    if (movingToBgv.has(candidateId)) {
      return;
    }

    // Mark as in-progress
    setMovingToBgv(prev => new Set(prev).add(candidateId));

    try {
      setError("");
      
      // Generate start date 2 weeks from now if not set
      const startDate = candidate.startDate || candidate.confirmedStartDate || (() => {
        const date = new Date();
        date.setDate(date.getDate() + 14);
        return date.toISOString().split('T')[0];
      })();

      // Send to BGV app
      await candidatesAPI.moveToBgv({
        candidateId: candidate.id,
        name: `${candidate.firstName} ${candidate.lastName}`,
        email: candidate.workEmail,
        role: candidate.jobTitle,
        location: candidate.location,
        startDate,
      });

      console.log(`✅ Candidate ${candidate.firstName} ${candidate.lastName} moved to BGV`);
      
      // Update candidate stage to "Background Check" and set bgvStatus to PENDING
      // This updates UI immediately and syncs to backend
      const updatedCandidate: Candidate = {
        ...candidate,
        stage: "Background Check",
        bgvStatus: "PENDING",
        bgvUpdatedAt: new Date().toISOString(),
      };
      updateCandidate(updatedCandidate);

    } catch (err: any) {
      console.error(`❌ Failed to move candidate to BGV:`, err);
      setError(err.response?.data?.error || err.message || "Failed to move candidate to BGV");
    } finally {
      setMovingToBgv(prev => {
        const updated = new Set(prev);
        updated.delete(candidateId);
        return updated;
      });
    }
  };

  const handleMarkAsHired = (candidateId: string) => {
    const candidate = getCandidateById(candidateId);
    if (candidate) {
      setSelectedCandidateForHire(candidate);
      setShowStartDateModal(true);
    }
  };

  const handleConfirmStartDate = async (startDate: string) => {
    if (!selectedCandidateForHire) return;

    try {
      // Confirm start date
      await candidatesAPI.confirmStartDate(selectedCandidateForHire.id, startDate);

      // Mark as hired - bypass BGV check to go directly to mapping app
      const response = await candidatesAPI.markAsHired(selectedCandidateForHire.id, true);
      updateCandidate(response.data.candidate);

      // Start polling for sync status
      const newSyncStatuses = new Map(syncStatuses);
      newSyncStatuses.set(selectedCandidateForHire.id, { syncing: true });
      setSyncStatuses(newSyncStatuses);

      // Poll sync status every 2 seconds
      const interval = setInterval(async () => {
        try {
          const syncResponse = await candidatesAPI.getSyncStatus(
            selectedCandidateForHire.id
          );
          const updatedStatuses = new Map(syncStatuses);
          updatedStatuses.set(selectedCandidateForHire.id, syncResponse.data);
          setSyncStatuses(updatedStatuses);

          // Stop polling when fully synced
          if (
            syncResponse.data.syncStatus?.mappingAppSync?.synced &&
            syncResponse.data.syncStatus?.jiraSync?.synced
          ) {
            clearInterval(interval);
            const pollIntervals = new Map(syncPolling);
            pollIntervals.delete(selectedCandidateForHire.id);
            setSyncPolling(pollIntervals);
          }
        } catch (err) {
          console.error("Error polling sync status:", err);
        }
      }, 2000);

      const pollIntervals = new Map(syncPolling);
      pollIntervals.set(selectedCandidateForHire.id, interval);
      setSyncPolling(pollIntervals);

      setShowStartDateModal(false);
      setSelectedCandidateForHire(null);
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Failed to mark candidate as hired";
      setError(errorMsg);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    window.location.href = "/";
  };

  const handleViewCandidate = (candidate: Candidate) => {
    // Always get the latest version from context
    const latestCandidate = getCandidateById(candidate.id);
    setSelectedViewCandidate(latestCandidate || candidate);
    setIsViewModalOpen(true);
  };

  const handleUpdateCandidate = (updatedCandidate: Candidate) => {
    // Update candidate in centralized context
    updateCandidate(updatedCandidate);
  };

  const handleSelectCandidate = (candidateId: string) => {
    const newSelected = new Set(selectedCandidates);
    if (newSelected.has(candidateId)) {
      newSelected.delete(candidateId);
    } else {
      newSelected.add(candidateId);
    }
    setSelectedCandidates(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedCandidates.size === filteredCandidates.length) {
      setSelectedCandidates(new Set());
    } else {
      setSelectedCandidates(new Set(filteredCandidates.map((c) => c.id)));
    }
  };

  const toggleCategory = (categoryName: string) => {
    setJobCategories(jobCategories.map(cat =>
      cat.name === categoryName ? { ...cat, expanded: !cat.expanded } : cat
    ));
  };

  const toggleJobSelection = (categoryName: string, jobName: string) => {
    setJobCategories(jobCategories.map(cat => {
      if (cat.name === categoryName && cat.jobs) {
        return {
          ...cat,
          jobs: cat.jobs.map(job =>
            job.name === jobName ? { ...job, selected: !job.selected } : job
          )
        };
      }
      return cat;
    }));
  };

  // Filter categories based on search query
  const getFilteredCategories = (): JobCategory[] => {
    if (!searchQuery.trim()) {
      return jobCategories;
    }

    const query = searchQuery.toLowerCase();
    const filtered: JobCategory[] = [];
    
    jobCategories.forEach(cat => {
      // Filter jobs within category
      const filteredJobs = cat.jobs?.filter(job =>
        job.name.toLowerCase().includes(query)
      );

      // Show category if name matches or has matching jobs
      const categoryMatches = cat.name.toLowerCase().includes(query);
      
      if (categoryMatches || (filteredJobs && filteredJobs.length > 0)) {
        filtered.push({
          ...cat,
          jobs: categoryMatches ? cat.jobs : filteredJobs,
          expanded: true, // Auto-expand when searching
        });
      }
    });
    
    return filtered;
  };

  // Get selected job titles for filtering
  const getSelectedJobTitles = (): string[] => {
    const selectedJobs: string[] = [];
    jobCategories.forEach(cat => {
      cat.jobs?.forEach(job => {
        if (job.selected) {
          selectedJobs.push(job.name);
        }
      });
    });
    return selectedJobs;
  };

  // Filter candidates based on active tab and sub-stage
  const leads = candidates.filter((c) => c.status === "Draft"); // Backend uses "Draft", we display as "Lead"
  const applicants = candidates.filter((c) => c.status === "Applicant");
  
  // Interview pipeline includes: Interview status + Hired status (all stages in the interview process)
  const interviewCandidates = candidates.filter((c) => c.status === "Interview" || c.status === "Hired");

  // Get counts for each interview sub-stage - REAL-TIME DATA
  // Interview total = All Interview + Offer + Background Check + Hired
  const getInterviewStageCount = (stage: InterviewSubStageType): number => {
    switch (stage) {
      case "All Interview":
        // ALL candidates in interview pipeline (master list)
        return interviewCandidates.length;
      case "Offer":
        // Candidates in Offer stage
        return interviewCandidates.filter(c => 
          c.status === "Interview" && c.stage === "Offer"
        ).length;
      case "Background Check":
        // Candidates in Background Check stage
        return interviewCandidates.filter(c => 
          c.status === "Interview" && c.stage === "Background Check"
        ).length;
      case "Hired":
        // Candidates who have been hired
        return interviewCandidates.filter(c => c.status === "Hired").length;
      default:
        return 0;
    }
  };

  const getFilteredCandidates = () => {
    let filtered: Candidate[] = [];
    
    switch (activeTab) {
      case "Lead":
        filtered = leads;
        break;
      case "Applicant":
        filtered = applicants;
        break;
      case "Interview":
        switch (interviewSubStage) {
          case "All Interview":
            // Show ALL candidates in interview pipeline (master list)
            filtered = interviewCandidates;
            break;
          case "Offer":
            // Show only candidates with stage="Offer"
            filtered = interviewCandidates.filter(c => 
              c.status === "Interview" && c.stage === "Offer"
            );
            break;
          case "Background Check":
            // Show candidates with stage="Background Check"
            filtered = interviewCandidates.filter(c => 
              c.status === "Interview" && c.stage === "Background Check"
            );
            break;
          case "Hired":
            // Show candidates who have been hired
            filtered = interviewCandidates.filter(c => c.status === "Hired");
            break;
          default:
            filtered = interviewCandidates;
        }
        break;
      default:
        filtered = candidates;
    }

    // Apply job title filter if any jobs are selected
    const selectedJobs = getSelectedJobTitles();
    if (selectedJobs.length > 0) {
      filtered = filtered.filter(c => selectedJobs.includes(c.jobTitle));
    }

    return filtered;
  };

  const filteredCandidates = getFilteredCandidates();

  // Get action button for each candidate
  const getActionButton = (candidate: Candidate) => {
    if (candidate.status === "Draft") { // Backend uses "Draft" for Lead stage
      return (
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleViewCandidate(candidate)}
            className="bg-gray-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-gray-700 transition-colors"
          >
            View
          </button>
          <button
            onClick={() => handleMoveCandidate(candidate.id, "Applicant")}
            className="bg-blue-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            Move to Applicants
          </button>
        </div>
      );
    } else if (candidate.status === "Applicant") {
      return (
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleViewCandidate(candidate)}
            className="bg-gray-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-gray-700 transition-colors"
          >
            View
          </button>
          <button
            onClick={() => handleMoveCandidate(candidate.id, "Interview")}
            className="bg-purple-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-purple-700 transition-colors"
          >
            Move to Interview
          </button>
        </div>
      );
    } else if (candidate.status === "Interview") {
      // Get BGV status for display
      const bgvData = bgvStatuses.get(candidate.id);
      const bgvStatus = bgvData?.bgvStatus || candidate.bgvStatus || "PENDING";
      const isAutoHiring = autoHiringInProgress.has(candidate.id);
      const isMovingToBgv = movingToBgv.has(candidate.id);
      
      // Show "Move to BGV" button for Offer stage candidates
      const showMoveToBgvButton = candidate.stage === "Offer";
      // Show "In BGV" for Background Check stage candidates
      const isInBgv = candidate.stage === "Background Check";
      
      return (
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleViewCandidate(candidate)}
            className="bg-gray-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-gray-700 transition-colors"
          >
            View
          </button>
          {showMoveToBgvButton ? (
            // Move to BGV button for Offer stage
            isMovingToBgv ? (
              <button
                disabled={true}
                className="bg-orange-500 text-white px-3 py-1.5 rounded text-sm font-medium cursor-wait flex items-center gap-2"
              >
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                </svg>
                Moving...
              </button>
            ) : (
              <button
                onClick={() => handleMoveToBgv(candidate.id)}
                className="bg-orange-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-orange-700 transition-colors"
              >
                Move to BGV
              </button>
            )
          ) : isInBgv ? (
            // Show Mark as Hired button for Background Check stage
            isAutoHiring ? (
              <button
                disabled={true}
                className="bg-yellow-500 text-white px-3 py-1.5 rounded text-sm font-medium cursor-wait flex items-center gap-2"
              >
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                </svg>
                Auto-Hiring...
              </button>
            ) : (
              <button
                onClick={() => handleMarkAsHired(candidate.id)}
                className="bg-green-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-green-700 transition-colors"
              >
                Mark as Hired
              </button>
            )
          ) : isAutoHiring ? (
            <button
              disabled={true}
              className="bg-yellow-500 text-white px-3 py-1.5 rounded text-sm font-medium cursor-wait flex items-center gap-2"
            >
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
              </svg>
              Auto-Hiring...
            </button>
          ) : (
            <button
              onClick={() => handleMarkAsHired(candidate.id)}
              className="bg-green-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-green-700 transition-colors"
            >
              Mark as Hired
            </button>
          )}
        </div>
      );
    } else if (candidate.status === "Hired") {
      const syncStatus = syncStatuses.get(candidate.id);
      return (
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleViewCandidate(candidate)}
            className="bg-gray-600 text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-gray-700 transition-colors"
          >
            View
          </button>
          <button
            disabled={true}
            className="bg-gray-400 text-white px-3 py-1.5 rounded text-sm font-medium cursor-not-allowed"
          >
            Hired
          </button>
          <SyncStatusBadge
            syncStatus={syncStatus}
            isLoading={syncStatus?.syncing}
          />
        </div>
      );
    }
  };

  const getBGVStatusBadge = (candidate: Candidate) => {
    // Get real BGV status from Verify App
    const bgvData = bgvStatuses.get(candidate.id);
    const bgvStatus: string = bgvData?.bgvStatus || candidate.bgvStatus || "PENDING";
    
    let bgColor = "bg-gray-100 text-gray-800";
    let label = bgvStatus;

    switch (bgvStatus) {
      case "PENDING":
        bgColor = "bg-gray-100 text-gray-800";
        label = "PENDING";
        break;
      case "IN_PROGRESS":
        bgColor = "bg-blue-100 text-blue-800";
        label = "IN PROGRESS";
        break;
      case "COMPLETED_CLEAR":
        bgColor = "bg-green-100 text-green-800";
        label = "COMPLETED - CLEAR";
        break;
      case "COMPLETED_REVIEW":
        bgColor = "bg-orange-100 text-orange-800";
        label = "COMPLETED - REVIEW";
        break;
      default:
        bgColor = "bg-gray-100 text-gray-800";
        label = "PENDING";
    }

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${bgColor}`}>
        {label}
      </span>
    );
  };

  const getStageBadge = (candidate: Candidate) => {
    let bgColor = "bg-gray-100 text-gray-800";
    let label: string = candidate.status;

    if (candidate.status === "Draft") { // Backend uses "Draft" for Lead stage
      bgColor = "bg-gray-100 text-gray-800";
      label = "Lead";
    } else if (candidate.status === "Applicant") {
      bgColor = "bg-yellow-100 text-yellow-800";
      label = "Applicant";
    } else if (candidate.status === "Interview" && candidate.stage) {
      bgColor = "bg-blue-100 text-blue-800";
      label = candidate.stage;
    } else if (candidate.status === "Hired") {
      bgColor = "bg-green-100 text-green-800";
      label = "Hired";
    }

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${bgColor}`}>
        {label}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-lg text-gray-600">Loading candidates...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex-shrink-0">
        <div className="p-4">
          {/* Search box */}
          <div className="mb-4">
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Search jobs"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="text-gray-400 hover:text-gray-600 text-lg"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {/* My open jobs section */}
          <div>
            <button className="flex items-center justify-between w-full mb-3 text-sm font-semibold text-gray-700">
              <span>My open jobs</span>
              <span className="text-gray-400 text-xs">▼</span>
            </button>

            {/* Job Categories */}
            <div className="space-y-1">
              {getFilteredCategories().length === 0 ? (
                <div className="text-sm text-gray-500 text-center py-4">
                  No jobs found matching "{searchQuery}"
                </div>
              ) : (
                getFilteredCategories().map((category) => (
                  <div key={category.name}>
                    <button
                      onClick={() => toggleCategory(category.name)}
                      className="flex items-center justify-between w-full py-1.5 px-2 hover:bg-gray-50 rounded text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-gray-400 text-xs">{category.expanded ? "▼" : "▶"}</span>
                        <span className="text-gray-700 font-medium">{category.name}</span>
                      </div>
                      <span className="text-gray-500 text-xs">{category.count}</span>
                    </button>
                    
                    {category.expanded && category.jobs && (
                      <div className="ml-6 mt-1 space-y-1">
                        {category.jobs.map((job) => (
                          <div key={job.name} className="flex items-center gap-2 py-1">
                            <input
                              type="checkbox"
                              id={`job-${job.name}`}
                              checked={job.selected}
                              onChange={() => toggleJobSelection(category.name, job.name)}
                              className="w-3.5 h-3.5 text-blue-600 rounded border-gray-300 cursor-pointer"
                            />
                            <label htmlFor={`job-${job.name}`} className="text-sm text-gray-700 flex-1 cursor-pointer">
                              {job.name}
                            </label>
                            <span className="text-xs text-gray-500">{job.count}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="bg-white border-b border-gray-200 flex-shrink-0">
          <div className="px-6 py-3 flex justify-between items-center">
            <div className="flex items-center gap-6">
              <h1 className="text-xl font-bold text-gray-900">Candidates</h1>
              <nav className="flex gap-6">
                <button className="text-sm text-gray-600 hover:text-gray-900">
                  Jobs
                </button>
                <button className="text-sm text-gray-600 hover:text-gray-900">
                  Interviews
                </button>
                <button className="text-sm text-gray-600 hover:text-gray-900">
                  Referrals
                </button>
                <button className="text-sm text-gray-600 hover:text-gray-900">
                  Visual Insights
                </button>
              </nav>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-semibold hover:bg-blue-700 transition-colors"
              >
                + ADD CANDIDATE
              </button>
              <button
                onClick={handleLogout}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-auto">
          <div className="p-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}

            {/* Candidates Container */}
            <div className="bg-white rounded shadow">
              {/* All Candidates Header */}
              <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-gray-900">All candidates</h2>
                  <button className="text-gray-400 hover:text-gray-600 text-sm">▼</button>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <button className="text-red-600 hover:text-red-700 flex items-center gap-1">
                    <span>📌</span> Archive
                  </button>
                  <button className="text-gray-600 hover:text-gray-900 flex items-center gap-1">
                    <span>📋</span> Recommendations
                  </button>
                </div>
              </div>

              {/* Tabs Row */}
              <div className="border-b border-gray-200 flex items-center px-6">
                <button
                  onClick={() => setActiveTab("Lead")}
                  className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${
                    activeTab === "Lead"
                      ? "text-gray-900 border-orange-500"
                      : "text-gray-600 border-transparent hover:text-gray-900"
                  }`}
                >
                  Lead <span className="text-gray-500">({leads.length})</span>
                </button>
                <button
                  onClick={() => setActiveTab("Applicant")}
                  className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${
                    activeTab === "Applicant"
                      ? "text-gray-900 border-orange-500"
                      : "text-gray-600 border-transparent hover:text-gray-900"
                  }`}
                >
                  Applicant <span className="text-gray-500">({applicants.length})</span>
                </button>
                <button
                  onClick={() => {
                    setActiveTab("Interview");
                    setInterviewSubStage("All Interview");
                  }}
                  className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors ${
                    activeTab === "Interview"
                      ? "text-gray-900 border-orange-500"
                      : "text-gray-600 border-transparent hover:text-gray-900"
                  }`}
                >
                  Interview <span className="text-gray-500">({interviewCandidates.length})</span>
                </button>
              </div>

              {/* Interview Sub-stages (only show when Interview tab is active) */}
              {activeTab === "Interview" && (
                <div className="border-b border-gray-200 bg-gray-50">
                  <div className="flex items-center px-6 overflow-x-auto">
                    <button
                      onClick={() => setInterviewSubStage("All Interview")}
                      className={`px-4 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                        interviewSubStage === "All Interview"
                          ? "text-gray-900 border-orange-500 bg-white"
                          : "text-gray-600 border-transparent hover:text-gray-900"
                      }`}
                    >
                      All Interview
                      <span className="ml-2 text-gray-500">{getInterviewStageCount("All Interview")}</span>
                    </button>
                    <button
                      onClick={() => setInterviewSubStage("Offer")}
                      className={`px-4 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                        interviewSubStage === "Offer"
                          ? "text-gray-900 border-orange-500 bg-white"
                          : "text-gray-600 border-transparent hover:text-gray-900"
                      }`}
                    >
                      Offer
                      <span className="ml-2 text-gray-500">{getInterviewStageCount("Offer")}</span>
                    </button>
                    <button
                      onClick={() => setInterviewSubStage("Background Check")}
                      className={`px-4 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                        interviewSubStage === "Background Check"
                          ? "text-gray-900 border-orange-500 bg-white"
                          : "text-gray-600 border-transparent hover:text-gray-900"
                      }`}
                    >
                      Background Check
                      <span className="ml-2 text-gray-500">{getInterviewStageCount("Background Check")}</span>
                    </button>
                    <button
                      onClick={() => setInterviewSubStage("Hired")}
                      className={`px-4 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                        interviewSubStage === "Hired"
                          ? "text-gray-900 border-orange-500 bg-white"
                          : "text-gray-600 border-transparent hover:text-gray-900"
                      }`}
                    >
                      Hired
                      <span className="ml-2 text-gray-500">{getInterviewStageCount("Hired")}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Bulk Actions Toolbar */}
              <div className="border-b border-gray-200 px-6 py-2 bg-gray-50 flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={selectedCandidates.size === filteredCandidates.length && filteredCandidates.length > 0}
                  onChange={handleSelectAll}
                  className="w-4 h-4"
                />
                <button className="text-gray-500 hover:text-gray-700">
                  ▼
                </button>
                <span className="text-sm text-gray-700">
                  {selectedCandidates.size} selected
                </span>
                <div className="flex items-center gap-2 ml-4">
                  <button className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200 rounded">
                    <span>📊</span> STAGE
                  </button>
                  <button className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200 rounded">
                    <span>📦</span> ARCHIVE
                  </button>
                  <button className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200 rounded">
                    <span>🏷️</span> TAG
                  </button>
                  <button className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200 rounded">
                    <span>📤</span> SHARE
                  </button>
                  <button className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200 rounded">
                    <span>✉️</span> EMAIL
                  </button>
                  <button className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200 rounded">
                    <span>🔀</span> MERGE
                  </button>
                  <button className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-200 rounded">
                    <span>😴</span> SNOOZE
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={selectedCandidates.size === filteredCandidates.length && filteredCandidates.length > 0}
                          onChange={handleSelectAll}
                          className="w-4 h-4"
                        />
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Job Title
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Location
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        BGV Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredCandidates.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                          No candidates in this stage
                        </td>
                      </tr>
                    ) : (
                      filteredCandidates.map((candidate) => (
                        <tr key={candidate.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4">
                            <input
                              type="checkbox"
                              checked={selectedCandidates.has(candidate.id)}
                              onChange={() => handleSelectCandidate(candidate.id)}
                              className="w-4 h-4"
                            />
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm font-medium text-gray-900">
                              {candidate.firstName} {candidate.lastName}
                            </div>
                            <div className="text-sm text-gray-500">
                              {candidate.workEmail}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">
                            {candidate.jobTitle}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">
                            {candidate.location}
                          </td>
                          <td className="px-6 py-4">
                            {activeTab === "Interview" ? (
                              getBGVStatusBadge(candidate)
                            ) : (
                              getStageBadge(candidate)
                            )}
                          </td>
                          <td className="px-6 py-4">
                            {getActionButton(candidate)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Add Candidate Modal */}
      <AddCandidateModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddCandidate}
        isSubmitting={isSubmitting}
        existingCandidates={candidates}
      />

      {/* View Candidate Modal */}
      <ViewCandidateModal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setSelectedViewCandidate(null);
        }}
        candidate={selectedViewCandidate}
        onUpdate={handleUpdateCandidate}
      />

      {/* Hired Start Date Modal */}
      <HiredStartDateModal
        isOpen={showStartDateModal}
        candidateName={
          selectedCandidateForHire
            ? `${selectedCandidateForHire.firstName} ${selectedCandidateForHire.lastName}`
            : ""
        }
        onConfirm={handleConfirmStartDate}
        onCancel={() => {
          setShowStartDateModal(false);
          setSelectedCandidateForHire(null);
        }}
      />
    </div>
  );
};
