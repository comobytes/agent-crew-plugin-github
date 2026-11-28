import { defineWebPlugin } from '@comobytes/agent-crew-sdk/web';
import { GithubNewTask } from './GithubNewTask';
import { GithubTab } from './GithubTab';

export default defineWebPlugin({ Tab: GithubTab, NewTask: GithubNewTask });
