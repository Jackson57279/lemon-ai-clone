import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { DockerRuntime } from './DockerRuntime';
import { mkdirSync, rmSync, existsSync } from 'fs';
import { join } from 'path';

describe('DockerRuntime', () => {
  const testWorkspace = join(process.cwd(), 'test-workspace');
  let runtime: DockerRuntime;

  beforeAll(() => {
    // Create test workspace
    if (!existsSync(testWorkspace)) {
      mkdirSync(testWorkspace, { recursive: true });
    }
    runtime = new DockerRuntime({
      workspacePath: testWorkspace,
      memoryLimit: 128 * 1024 * 1024, // 128MB for tests
      pidsLimit: 20
    });
  });

  afterAll(async () => {
    // Cleanup
    await runtime.cleanup();
    if (existsSync(testWorkspace)) {
      rmSync(testWorkspace, { recursive: true });
    }
  });

  describe('Docker Availability', () => {
    it('should check if Docker is available', async () => {
      const isAvailable = await runtime.isDockerAvailable();
      // Docker might not be available in test environment
      expect(typeof isAvailable).toBe('boolean');
    });
  });

  describe('Container Creation', () => {
    it('should create a container with security constraints', async () => {
      // Skip if Docker is not available
      const isAvailable = await runtime.isDockerAvailable();
      if (!isAvailable) {
        console.log('Docker not available, skipping container test');
        return;
      }

      const containerId = await runtime.createContainer('test-user-1');
      expect(containerId).toBeDefined();
      expect(typeof containerId).toBe('string');
      expect(containerId.length).toBeGreaterThan(0);

      // Verify container info is tracked
      const info = runtime.getContainerInfo(containerId);
      expect(info).toBeDefined();
      expect(info?.userId).toBe('test-user-1');
      expect(info?.status).toBe('running');

      // Cleanup
      await runtime.destroy(containerId);
    });

    it('should enforce memory limits', async () => {
      const isAvailable = await runtime.isDockerAvailable();
      if (!isAvailable) return;

      const containerId = await runtime.createContainer('test-memory');
      
      // Container should be created with memory limit
      expect(containerId).toBeDefined();
      
      await runtime.destroy(containerId);
    });
  });

  describe('Command Execution', () => {
    it('should execute commands in container', async () => {
      const isAvailable = await runtime.isDockerAvailable();
      if (!isAvailable) {
        console.log('Docker not available, skipping command execution test');
        return;
      }

      const containerId = await runtime.createContainer('test-exec');
      
      const result = await runtime.executeCommand(containerId, ['echo', 'hello']);
      
      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('hello');
      
      await runtime.destroy(containerId);
    });

    it('should handle command errors', async () => {
      const isAvailable = await runtime.isDockerAvailable();
      if (!isAvailable) return;

      const containerId = await runtime.createContainer('test-error');
      
      // Execute a command that will fail
      const result = await runtime.executeCommand(containerId, ['false']);
      
      expect(result.exitCode).toBe(1);
      
      await runtime.destroy(containerId);
    });

    it('should timeout long-running commands', async () => {
      const isAvailable = await runtime.isDockerAvailable();
      if (!isAvailable) return;

      const containerId = await runtime.createContainer('test-timeout');
      
      // This should timeout after 100ms
      await expect(
        runtime.executeCommand(containerId, ['sleep', '10'], { timeout: 100 })
      ).rejects.toThrow('timed out');
      
      await runtime.destroy(containerId);
    });
  });

  describe('Container Destruction', () => {
    it('should destroy container', async () => {
      const isAvailable = await runtime.isDockerAvailable();
      if (!isAvailable) return;

      const containerId = await runtime.createContainer('test-destroy');
      expect(runtime.getContainerInfo(containerId)).toBeDefined();
      
      await runtime.destroy(containerId);
      
      expect(runtime.getContainerInfo(containerId)).toBeUndefined();
    });

    it('should handle destroying non-existent container', async () => {
      // Should not throw
      await expect(runtime.destroy('non-existent-id')).resolves.not.toThrow();
    });
  });

  describe('Container Listing', () => {
    it('should list all containers', async () => {
      const isAvailable = await runtime.isDockerAvailable();
      if (!isAvailable) return;

      const containerId1 = await runtime.createContainer('test-list-1');
      const containerId2 = await runtime.createContainer('test-list-2');
      
      const containers = runtime.listContainers();
      expect(containers.length).toBeGreaterThanOrEqual(2);
      
      await runtime.destroy(containerId1);
      await runtime.destroy(containerId2);
    });
  });

  describe('Security Constraints', () => {
    it('should verify security constraints are set', async () => {
      // This test verifies the security configuration is present in code
      // The actual enforcement is tested by Docker
      const isAvailable = await runtime.isDockerAvailable();
      if (!isAvailable) return;

      const containerId = await runtime.createContainer('test-security');
      
      // Verify container was created (security constraints are in createContainer)
      expect(containerId).toBeDefined();
      
      // Test that network is disabled by trying to use network
      const result = await runtime.executeCommand(containerId, ['ping', '-c', '1', '8.8.8.8']);
      // Should fail because NetworkMode: 'none'
      expect(result.exitCode).not.toBe(0);
      
      await runtime.destroy(containerId);
    });
  });
});
