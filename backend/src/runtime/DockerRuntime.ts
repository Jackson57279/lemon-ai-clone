import Docker from 'dockerode';
import { EventEmitter } from 'events';

export interface DockerRuntimeOptions {
  workspacePath: string;
  memoryLimit?: number; // in bytes, default 256MB
  pidsLimit?: number; // default 50
}

export interface ContainerInfo {
  id: string;
  userId: string;
  status: 'creating' | 'running' | 'stopped' | 'error';
  createdAt: Date;
}

export class DockerRuntime extends EventEmitter {
  private docker: Docker;
  private containers: Map<string, ContainerInfo> = new Map();
  private workspacePath: string;
  private memoryLimit: number;
  private pidsLimit: number;

  constructor(options: DockerRuntimeOptions) {
    super();
    this.docker = new Docker();
    this.workspacePath = options.workspacePath;
    this.memoryLimit = options.memoryLimit || 256 * 1024 * 1024; // 256MB default
    this.pidsLimit = options.pidsLimit || 50;
  }

  /**
   * Create a secure sandbox container for a user
   * CRITICAL: All security constraints must be enforced
   */
  async createContainer(userId: string): Promise<string> {
    try {
      const containerName = `lemonai-sandbox-${userId}`;
      
      // Security-hardened container configuration
      const container = await this.docker.createContainer({
        Image: 'node:22-slim',
        name: containerName,
        Cmd: ['sleep', 'infinity'], // Keep container running
        WorkingDir: '/workspace',
        HostConfig: {
          // ⚠️ MANDATORY: No network access
          NetworkMode: 'none',
          
          // ⚠️ MANDATORY: Read-only root filesystem
          ReadonlyRootfs: true,
          
          // ⚠️ MANDATORY: Memory limits
          Memory: this.memoryLimit,
          MemorySwap: this.memoryLimit, // Disable swap
          
          // ⚠️ MANDATORY: Process limits (prevent fork bombs)
          PidsLimit: this.pidsLimit,
          
          // ⚠️ MANDATORY: Security options
          SecurityOpt: ['no-new-privileges:true'],
          
          // ⚠️ MANDATORY: Drop all capabilities
          CapDrop: ['ALL'],
          
          // Auto-remove container when stopped
          AutoRemove: true,
          
          // Writable tmpfs mounts
          Tmpfs: {
            '/tmp': 'rw,noexec,nosuid,size=50m',
            '/workspace': 'rw,noexec,nosuid,size=100m'
          },
          
          // Bind mount workspace (NEVER mount Docker socket!)
          Binds: [`${this.workspacePath}:/workspace:rw`]
        },
        
        // Environment variables
        Env: [
          'NODE_ENV=production',
          'USER_ID=' + userId
        ]
      });

      await container.start();

      const containerInfo: ContainerInfo = {
        id: container.id,
        userId,
        status: 'running',
        createdAt: new Date()
      };

      this.containers.set(container.id, containerInfo);
      this.emit('containerCreated', containerInfo);

      return container.id;
    } catch (error) {
      this.emit('error', { userId, error });
      throw new Error(`Failed to create container for user ${userId}: ${error}`);
    }
  }

  /**
   * Execute a command in a sandbox container
   */
  async executeCommand(
    containerId: string, 
    command: string[], 
    options: { timeout?: number } = {}
  ): Promise<{ stdout: string; stderr: string; exitCode: number }> {
    const containerInfo = this.containers.get(containerId);
    if (!containerInfo) {
      throw new Error(`Container ${containerId} not found`);
    }

    try {
      const container = this.docker.getContainer(containerId);
      
      // Create exec instance
      const exec = await container.exec({
        Cmd: command,
        AttachStdout: true,
        AttachStderr: true,
        WorkingDir: '/workspace'
      });

      // Start exec and collect output
      const stream = await exec.start({});
      
      let stdout = '';
      let stderr = '';

      return new Promise((resolve, reject) => {
        const timeout = options.timeout || 30000; // 30s default
        const timeoutId = setTimeout(() => {
          reject(new Error(`Command timed out after ${timeout}ms`));
        }, timeout);

        stream.on('data', (chunk: Buffer) => {
          // Docker multiplexes stdout/stderr in the stream
          // First 8 bytes are header, rest is data
          if (chunk.length > 8) {
            const header = chunk.slice(0, 8);
            const data = chunk.slice(8).toString('utf-8');
            const streamType = header[0]; // 1 = stdout, 2 = stderr
            
            if (streamType === 1) {
              stdout += data;
            } else if (streamType === 2) {
              stderr += data;
            }
          }
        });

        stream.on('end', async () => {
          clearTimeout(timeoutId);
          
          try {
            const execInfo = await exec.inspect();
            resolve({
              stdout,
              stderr,
              exitCode: execInfo.ExitCode || 0
            });
          } catch (error) {
            reject(error);
          }
        });

        stream.on('error', (error) => {
          clearTimeout(timeoutId);
          reject(error);
        });
      });
    } catch (error) {
      this.emit('error', { containerId, command, error });
      throw new Error(`Failed to execute command in container ${containerId}: ${error}`);
    }
  }

  /**
   * Destroy a sandbox container
   */
  async destroy(containerId: string): Promise<void> {
    const containerInfo = this.containers.get(containerId);
    if (!containerInfo) {
      return; // Already destroyed or never existed
    }

    try {
      const container = this.docker.getContainer(containerId);
      
      // Stop the container (with timeout)
      try {
        await container.stop({ t: 10 });
      } catch (error) {
        // Container might already be stopped
      }

      // Remove the container
      await container.remove({ force: true });
      
      this.containers.delete(containerId);
      this.emit('containerDestroyed', { containerId, userId: containerInfo.userId });
    } catch (error) {
      this.emit('error', { containerId, error });
      throw new Error(`Failed to destroy container ${containerId}: ${error}`);
    }
  }

  /**
   * Get container info
   */
  getContainerInfo(containerId: string): ContainerInfo | undefined {
    return this.containers.get(containerId);
  }

  /**
   * List all active containers
   */
  listContainers(): ContainerInfo[] {
    return Array.from(this.containers.values());
  }

  /**
   * Check if Docker is available
   */
  async isDockerAvailable(): Promise<boolean> {
    try {
      await this.docker.ping();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Cleanup all containers
   */
  async cleanup(): Promise<void> {
    const containerIds = Array.from(this.containers.keys());
    await Promise.all(containerIds.map(id => this.destroy(id)));
  }
}
