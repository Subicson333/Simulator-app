/**
 * Outlook Orientation API Client
 * 
 * API client for interacting with Outlook-based orientation scheduling endpoints.
 * Provides typed methods for all orientation scheduling operations.
 */

import axios, { AxiosInstance } from 'axios';
import {
  GetSessionsResponse,
  GetHireStatusResponse,
  RetrySchedulingResponse,
  GetCapacityAlertsResponse,
  GetStatisticsResponse,
  RunJobResponse,
  TestAuthResponse,
  GetUpcomingResponse,
  GetRecordsResponse,
  OrientationSchedulingStatus
} from '../types/outlookOrientation.types';

/**
 * Outlook Orientation API Client Class
 */
export class OutlookOrientationApi {
  private axiosInstance: AxiosInstance;
  private baseUrl: string;

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl || process.env.REACT_APP_API_URL || 'http://localhost:5001';
    
    this.axiosInstance = axios.create({
      baseURL: `${this.baseUrl}/api/outlook-orientation`,
      timeout: 30000, // 30 seconds
      headers: {
        'Content-Type': 'application/json'
      }
    });

    // Add request interceptor for auth token
    this.axiosInstance.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('authToken');
        if (token) {
          config.headers.Authorization = `Basic ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );
  }

  /**
   * Get upcoming orientation sessions from Outlook calendar
   * 
   * @param daysAhead Number of days to look ahead (default: 30)
   * @returns Array of orientation sessions with capacity info
   */
  async getSessions(daysAhead: number = 30): Promise<GetSessionsResponse> {
    const response = await this.axiosInstance.get('/sessions', {
      params: { days: daysAhead }
    });
    return response.data;
  }

  /**
   * Get orientation scheduling status for a specific hire
   * 
   * @param hireId Hire ID
   * @returns Scheduling records for the hire
   */
  async getHireStatus(hireId: string): Promise<GetHireStatusResponse> {
    const response = await this.axiosInstance.get(`/hires/${hireId}`);
    return response.data;
  }

  /**
   * Retry failed orientation scheduling for a hire
   * 
   * @param hireId Hire ID
   * @returns New scheduling result
   */
  async retryScheduling(hireId: string): Promise<RetrySchedulingResponse> {
    const response = await this.axiosInstance.post(`/retry/${hireId}`);
    return response.data;
  }

  /**
   * Get capacity alerts for full or near-full sessions
   * 
   * @returns Array of capacity alerts
   */
  async getCapacityAlerts(): Promise<GetCapacityAlertsResponse> {
    const response = await this.axiosInstance.get('/alerts');
    return response.data;
  }

  /**
   * Get comprehensive statistics about orientation scheduling
   * 
   * @returns Statistics including database stats and job status
   */
  async getStatistics(): Promise<GetStatisticsResponse> {
    const response = await this.axiosInstance.get('/stats');
    return response.data;
  }

  /**
   * Manually trigger the orientation scheduling job
   * 
   * @returns Job execution results
   */
  async runSchedulingJob(): Promise<RunJobResponse> {
    const response = await this.axiosInstance.post('/job/run');
    return response.data;
  }

  /**
   * Test Microsoft Graph API authentication
   * 
   * @returns Authentication test result
   */
  async testAuthentication(): Promise<TestAuthResponse> {
    const response = await this.axiosInstance.get('/test-auth');
    return response.data;
  }

  /**
   * Get upcoming scheduled orientations
   * 
   * @param daysAhead Number of days to look ahead (default: 30)
   * @returns Array of upcoming orientation records
   */
  async getUpcoming(daysAhead: number = 30): Promise<GetUpcomingResponse> {
    const response = await this.axiosInstance.get('/upcoming', {
      params: { days: daysAhead }
    });
    return response.data;
  }

  /**
   * Get all scheduling records with optional status filter
   * 
   * @param status Optional status filter
   * @returns Array of scheduling records
   */
  async getRecords(status?: OrientationSchedulingStatus): Promise<GetRecordsResponse> {
    const response = await this.axiosInstance.get('/records', {
      params: status ? { status } : undefined
    });
    return response.data;
  }
}

// Export singleton instance
export const outlookOrientationApi = new OutlookOrientationApi();

export default outlookOrientationApi;
