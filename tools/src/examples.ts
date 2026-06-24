import fs from "node:fs";
import path from "node:path";
import { EXAMPLES_DIR } from "./paths.js";
import { loadManifest } from "./manifest.js";
import { validatePolicyXml } from "./validate.js";
import type { PolicyEntry } from "./schema-utils.js";

const DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

/** Curated, representative examples. Roots not listed get a minimal skeleton. */
const CURATED: Record<string, string> = {
  // --- new Apigee X policies ---
  CORS: `<CORS name="CORS-1">
  <DisplayName>CORS-1</DisplayName>
  <AllowOrigins>{request.header.origin}</AllowOrigins>
  <AllowMethods>GET, POST, PUT, DELETE, OPTIONS</AllowMethods>
  <AllowHeaders>Content-Type, Authorization</AllowHeaders>
  <ExposeHeaders>*</ExposeHeaders>
  <MaxAge>3628800</MaxAge>
  <AllowCredentials>false</AllowCredentials>
  <GeneratePreflightResponse>true</GeneratePreflightResponse>
  <IgnoreUnresolvedVariables>true</IgnoreUnresolvedVariables>
</CORS>`,
  GraphQL: `<GraphQL name="GraphQL-1">
  <DisplayName>GraphQL-1</DisplayName>
  <Source>request</Source>
  <OperationType>query</OperationType>
  <MaxDepth>10</MaxDepth>
  <MaxCount>10</MaxCount>
  <Action>parse</Action>
  <ResourceURL>graphql://schema.graphql</ResourceURL>
</GraphQL>`,
  HMAC: `<HMAC name="HMAC-1">
  <DisplayName>HMAC-1</DisplayName>
  <Algorithm>SHA256</Algorithm>
  <SecretKey ref="private.secretkey" encoding="base16"/>
  <Message>{request.content}</Message>
  <VerificationValue ref="request.header.signature" encoding="base16"/>
  <Output encoding="base64">calculated_hmac</Output>
  <IgnoreUnresolvedVariables>false</IgnoreUnresolvedVariables>
</HMAC>`,
  ExternalCallout: `<ExternalCallout name="External-Callout-1">
  <DisplayName>External-Callout-1</DisplayName>
  <GrpcConnection>
    <Server name="my-grpc-server"/>
    <Authentication>
      <GoogleIDToken>
        <Audience useTargetUrl="true"/>
      </GoogleIDToken>
    </Authentication>
  </GrpcConnection>
  <TimeoutMs>5000</TimeoutMs>
  <Configurations>
    <Property name="with.request.content">true</Property>
    <Property name="with.response.content">true</Property>
    <FlowVariable>example.flow.variable</FlowVariable>
  </Configurations>
</ExternalCallout>`,
  PublishMessage: `<PublishMessage name="Publish-Message-1">
  <DisplayName>Publish-Message-1</DisplayName>
  <Source>{request.content}</Source>
  <Attributes>
    <Attribute name="source">apigee</Attribute>
  </Attributes>
  <CloudPubSub>
    <Topic>projects/my-project/topics/my-topic</Topic>
  </CloudPubSub>
  <IgnoreUnresolvedVariables>true</IgnoreUnresolvedVariables>
</PublishMessage>`,
  ReadPropertySet: `<ReadPropertySet name="Read-Property-Set-1">
  <DisplayName>Read-Property-Set-1</DisplayName>
  <Read>
    <Name ref="environment.name">my-props</Name>
    <Key ref="request.headers.api-version">target</Key>
    <AssignTo>target_url</AssignTo>
    <DefaultValue>https://example.com/get</DefaultValue>
  </Read>
  <IgnoreUnresolvedVariables>false</IgnoreUnresolvedVariables>
</ReadPropertySet>`,
  VerifyIAM: `<VerifyIAM name="Verify-IAM-1">
  <DisplayName>Verify-IAM-1</DisplayName>
  <CredentialSource>request.header.authorization</CredentialSource>
</VerifyIAM>`,
  DataCapture: `<DataCapture name="Data-Capture-1">
  <DisplayName>Data-Capture-1</DisplayName>
  <Capture>
    <DataCollector>dc_response_time</DataCollector>
    <Collect ref="target.received.end.timestamp"/>
  </Capture>
</DataCapture>`,
  ParsePayload: `<ParsePayload name="Parse-Payload-1">
  <DisplayName>Parse-Payload-1</DisplayName>
  <Source>request</Source>
  <PayloadType>JSON-RPC-2.0</PayloadType>
  <Protocol>MCP</Protocol>
</ParsePayload>`,
  TraceCapture: `<TraceCapture name="Trace-Capture-1">
  <DisplayName>Trace-Capture-1</DisplayName>
  <Variables>
    <Variable name="user-tier" ref="verifyapikey.apiproduct.tier">unknown</Variable>
  </Variables>
  <IgnoreUnresolvedVariables>true</IgnoreUnresolvedVariables>
  <ThrowExceptionOnLimit>false</ThrowExceptionOnLimit>
</TraceCapture>`,
  AssertCondition: `<AssertCondition name="Assert-Condition-1">
  <DisplayName>Assert-Condition-1</DisplayName>
  <Condition>(request.verb = "POST") and (request.header.content-type = "application/json")</Condition>
</AssertCondition>`,
  HTTPModifier: `<HTTPModifier name="HTTP-Modifier-1">
  <DisplayName>HTTP-Modifier-1</DisplayName>
  <Set>
    <Headers>
      <Header name="X-RateLimit-Remaining">{ratelimit.Quota-1.available.count}</Header>
    </Headers>
  </Set>
  <AssignTo>response</AssignTo>
</HTTPModifier>`,
  RevokeOAuthV2: `<RevokeOAuthV2 name="Revoke-OAuth-v2-1">
  <DisplayName>Revoke-OAuth-v2-1</DisplayName>
  <AppId ref="request.queryparam.app_id"/>
  <Cascade>true</Cascade>
</RevokeOAuthV2>`,
  MonetizationLimitsCheck: `<MonetizationLimitsCheck name="Monetization-Limits-Check-1">
  <DisplayName>Monetization-Limits-Check-1</DisplayName>
  <IgnoreUnresolvedVariables>true</IgnoreUnresolvedVariables>
  <FaultResponse>
    <Set>
      <Payload contentType="application/json">{"error":"limit exceeded"}</Payload>
      <StatusCode>403</StatusCode>
    </Set>
  </FaultResponse>
</MonetizationLimitsCheck>`,
  // --- AI / GenAI ---
  LLMTokenQuota: `<LLMTokenQuota name="LLM-Token-Quota-1" type="rollingwindow">
  <DisplayName>LLM-Token-Quota-1</DisplayName>
  <Allow count="10000" countRef="verifyapikey.apiproduct.llmQuota.limit"/>
  <Interval ref="verifyapikey.apiproduct.llmQuota.interval">1</Interval>
  <TimeUnit ref="verifyapikey.apiproduct.llmQuota.timeunit">hour</TimeUnit>
  <Distributed>true</Distributed>
  <Synchronous>true</Synchronous>
  <LLMTokenUsageSource>{jsonPath('$.usageMetadata.totalTokenCount',response.content,true)}</LLMTokenUsageSource>
  <LLMModelSource>{jsonPath('$.model',response.content,true)}</LLMModelSource>
</LLMTokenQuota>`,
  SanitizeUserPrompt: `<SanitizeUserPrompt name="Sanitize-User-Prompt-1">
  <DisplayName>Sanitize-User-Prompt-1</DisplayName>
  <IgnoreUnresolvedVariables>true</IgnoreUnresolvedVariables>
  <ModelArmor>
    <TemplateName>projects/my-project/locations/us-central1/templates/my-template</TemplateName>
  </ModelArmor>
  <UserPromptSource>{jsonPath('$.contents[-1].parts[-1].text',request.content,true)}</UserPromptSource>
</SanitizeUserPrompt>`,
  SanitizeModelResponse: `<SanitizeModelResponse name="Sanitize-Model-Response-1">
  <DisplayName>Sanitize-Model-Response-1</DisplayName>
  <IgnoreUnresolvedVariables>true</IgnoreUnresolvedVariables>
  <ModelArmor>
    <TemplateName>projects/my-project/locations/us-central1/templates/my-template</TemplateName>
  </ModelArmor>
  <ModelResponseSource>{jsonPath('$.candidates[-1].content.parts[-1].text',response.content,true)}</ModelResponseSource>
</SanitizeModelResponse>`,
  SemanticCacheLookup: `<SemanticCacheLookup name="Semantic-Cache-Lookup-1">
  <DisplayName>Semantic-Cache-Lookup-1</DisplayName>
  <Embeddings>
    <VertexAI>
      <URL>https://us-central1-aiplatform.googleapis.com/v1/projects/PID/locations/us-central1/publishers/google/models/text-embedding-004:predict</URL>
    </VertexAI>
  </Embeddings>
  <SimilaritySearch>
    <VertexAI>
      <URL>https://ENDPOINT/v1/projects/PID/locations/us-central1/indexEndpoints/IEID:findNeighbors</URL>
      <DeployedIndexID>my-deployed-index</DeployedIndexID>
      <Threshold>0.9</Threshold>
    </VertexAI>
  </SimilaritySearch>
</SemanticCacheLookup>`,
  SemanticCachePopulate: `<SemanticCachePopulate name="Semantic-Cache-Populate-1">
  <DisplayName>Semantic-Cache-Populate-1</DisplayName>
  <Embeddings>
    <VertexAI>
      <URL>https://us-central1-aiplatform.googleapis.com/v1/projects/PID/locations/us-central1/publishers/google/models/text-embedding-004:predict</URL>
    </VertexAI>
  </Embeddings>
  <TTLInSeconds>3600</TTLInSeconds>
</SemanticCachePopulate>`,
  // --- Application Integration ---
  SetIntegrationRequest: `<SetIntegrationRequest name="Set-Integration-Request-1">
  <DisplayName>Set-Integration-Request-1</DisplayName>
  <ProjectId>my-project</ProjectId>
  <IntegrationName>my-integration</IntegrationName>
  <IntegrationRegion>us-central1</IntegrationRegion>
  <ApiTrigger>api_trigger/my-trigger</ApiTrigger>
  <Parameters>
    <Parameter name="orderId" type="STRING_VALUE" ref="request.queryparam.orderId"/>
  </Parameters>
</SetIntegrationRequest>`,
  IntegrationCallout: `<IntegrationCallout name="Integration-Callout-1">
  <DisplayName>Integration-Callout-1</DisplayName>
  <AsyncExecution>false</AsyncExecution>
  <Request clearPayload="true">integrationRequest</Request>
  <Response>integrationResponse</Response>
</IntegrationCallout>`,
  // --- Dialogflow ---
  ParseDialogflowRequest: `<ParseDialogflowRequest name="Parse-Dialogflow-Request-1">
  <DisplayName>Parse-Dialogflow-Request-1</DisplayName>
  <DialogflowVersion>V3</DialogflowVersion>
</ParseDialogflowRequest>`,
  SetDialogflowResponse: `<SetDialogflowResponse name="Set-Dialogflow-Response-1">
  <DisplayName>Set-Dialogflow-Response-1</DisplayName>
  <Source>response</Source>
  <DialogflowVersion>V3</DialogflowVersion>
</SetDialogflowResponse>`,
  // --- common everyday policies (safe orderings) ---
  AssignMessage: `<AssignMessage name="AM-SetVariables">
  <DisplayName>AM-SetVariables</DisplayName>
  <AssignVariable>
    <Name>my.var</Name>
    <Value>hello</Value>
  </AssignVariable>
  <Set>
    <Headers>
      <Header name="X-Custom">value</Header>
    </Headers>
  </Set>
  <IgnoreUnresolvedVariables>true</IgnoreUnresolvedVariables>
  <AssignTo createNew="false" type="request"/>
</AssignMessage>`,
  VerifyAPIKey: `<VerifyAPIKey name="Verify-API-Key-1">
  <DisplayName>Verify-API-Key-1</DisplayName>
  <APIKey ref="request.queryparam.apikey"/>
</VerifyAPIKey>`,
  OAuthV2: `<OAuthV2 name="OA-VerifyAccessToken">
  <DisplayName>OA-VerifyAccessToken</DisplayName>
  <Operation>VerifyAccessToken</Operation>
</OAuthV2>`,
  Quota: `<Quota name="Quota-1" type="calendar">
  <DisplayName>Quota-1</DisplayName>
  <Identifier ref="client_id"/>
  <Allow count="10000"/>
  <Interval>1</Interval>
  <DataStoreFailureModeOpen>false</DataStoreFailureModeOpen>
  <Distributed>true</Distributed>
  <PreciseAtSecondsLevel>false</PreciseAtSecondsLevel>
  <StartTime>2023-01-01 00:00:00</StartTime>
  <Synchronous>true</Synchronous>
  <TimeUnit>month</TimeUnit>
</Quota>`,
  RaiseFault: `<RaiseFault name="RF-1">
  <DisplayName>RF-1</DisplayName>
  <FaultResponse>
    <Set>
      <Headers>
        <Header name="Content-Type">application/json</Header>
      </Headers>
      <Payload contentType="application/json">{"error":"bad request"}</Payload>
      <StatusCode>400</StatusCode>
      <ReasonPhrase>Bad Request</ReasonPhrase>
    </Set>
  </FaultResponse>
  <IgnoreUnresolvedVariables>true</IgnoreUnresolvedVariables>
</RaiseFault>`,
  ServiceCallout: `<ServiceCallout name="SC-1">
  <DisplayName>SC-1</DisplayName>
  <Request>
    <Set>
      <Verb>GET</Verb>
    </Set>
    <IgnoreUnresolvedVariables>true</IgnoreUnresolvedVariables>
  </Request>
  <Response>calloutResponse</Response>
  <HTTPTargetConnection>
    <URL>https://example.com/data</URL>
  </HTTPTargetConnection>
  <Timeout>30000</Timeout>
</ServiceCallout>`,
  ExtractVariables: `<ExtractVariables name="EV-1">
  <DisplayName>EV-1</DisplayName>
  <IgnoreUnresolvedVariables>true</IgnoreUnresolvedVariables>
  <Source>request</Source>
  <VariablePrefix>apigee</VariablePrefix>
</ExtractVariables>`,
  JSONToXML: `<JSONToXML name="J2X-1">
  <DisplayName>J2X-1</DisplayName>
  <OutputVariable>response</OutputVariable>
  <Source>request</Source>
</JSONToXML>`,
  XMLToJSON: `<XMLToJSON name="X2J-1">
  <DisplayName>X2J-1</DisplayName>
  <OutputVariable>response</OutputVariable>
  <Source>request</Source>
</XMLToJSON>`,
  JavaCallout: `<JavaCallout name="JC-1">
  <DisplayName>JC-1</DisplayName>
  <ClassName>com.example.MyCallout</ClassName>
  <ResourceURL>java://my-callout.jar</ResourceURL>
</JavaCallout>`,
  Script: `<Script name="Script-1">
  <DisplayName>Script-1</DisplayName>
  <ResourceURL>py://myscript.py</ResourceURL>
</Script>`,
  FlowCallout: `<FlowCallout name="FC-1">
  <DisplayName>FC-1</DisplayName>
  <Parameters>
    <Parameter name="key">value</Parameter>
  </Parameters>
  <SharedFlowBundle>my-shared-flow</SharedFlowBundle>
</FlowCallout>`,
  KeyValueMapOperations: `<KeyValueMapOperations name="KVM-1" mapIdentifier="myMap">
  <DisplayName>KVM-1</DisplayName>
  <ExclusiveCache>false</ExclusiveCache>
  <Get assignTo="myvar" index="1">
    <Key>
      <Parameter>key1</Parameter>
    </Key>
  </Get>
  <Scope>environment</Scope>
</KeyValueMapOperations>`,
  OASValidation: `<OASValidation name="OAS-1">
  <DisplayName>OAS-1</DisplayName>
  <OASResource>oas://my-spec.yaml</OASResource>
  <Source>request</Source>
</OASValidation>`,
  JSONThreatProtection: `<JSONThreatProtection name="JTP-1">
  <DisplayName>JTP-1</DisplayName>
  <ArrayElementCount>20</ArrayElementCount>
  <ContainerDepth>10</ContainerDepth>
  <ObjectEntryCount>15</ObjectEntryCount>
  <ObjectEntryNameLength>50</ObjectEntryNameLength>
  <Source>request</Source>
  <StringValueLength>500</StringValueLength>
</JSONThreatProtection>`,
  LookupCache: `<LookupCache name="LC-1">
  <DisplayName>LC-1</DisplayName>
  <CacheKey>
    <Prefix>myprefix</Prefix>
    <KeyFragment ref="request.queryparam.id"/>
  </CacheKey>
  <CacheResource>myCache</CacheResource>
  <Scope>Exclusive</Scope>
  <AssignTo>cachedValue</AssignTo>
</LookupCache>`,
  PopulateCache: `<PopulateCache name="PC-1">
  <DisplayName>PC-1</DisplayName>
  <CacheKey>
    <KeyFragment ref="request.queryparam.id"/>
  </CacheKey>
  <Scope>Exclusive</Scope>
  <ExpirySettings>
    <TimeoutInSec>300</TimeoutInSec>
  </ExpirySettings>
  <Source>response.content</Source>
</PopulateCache>`,
  InvalidateCache: `<InvalidateCache name="IC-1">
  <DisplayName>IC-1</DisplayName>
  <CacheKey>
    <KeyFragment ref="request.queryparam.id"/>
  </CacheKey>
  <PurgeChildEntries>true</PurgeChildEntries>
</InvalidateCache>`,
  ResponseCache: `<ResponseCache name="RC-1">
  <DisplayName>RC-1</DisplayName>
  <CacheKey>
    <KeyFragment ref="request.uri"/>
  </CacheKey>
  <Scope>Exclusive</Scope>
  <ExpirySettings>
    <TimeoutInSec>300</TimeoutInSec>
  </ExpirySettings>
</ResponseCache>`,
  Javascript: `<Javascript name="JS-1" timeLimit="200">
  <DisplayName>JS-1</DisplayName>
  <ResourceURL>jsc://myscript.js</ResourceURL>
</Javascript>`,
  XSL: `<XSL name="XSL-1">
  <DisplayName>XSL-1</DisplayName>
  <ResourceURL>xsl://transform.xsl</ResourceURL>
  <Source>request</Source>
</XSL>`,
  RegularExpressionProtection: `<RegularExpressionProtection name="REP-1">
  <DisplayName>REP-1</DisplayName>
  <IgnoreUnresolvedVariables>false</IgnoreUnresolvedVariables>
  <Source>request</Source>
</RegularExpressionProtection>`,
  MessageLogging: `<MessageLogging name="ML-1">
  <DisplayName>ML-1</DisplayName>
  <BufferMessage>false</BufferMessage>
  <IgnoreUnresolvedVariables>true</IgnoreUnresolvedVariables>
  <NotificationIntervalInSec>0</NotificationIntervalInSec>
</MessageLogging>`,
  RaiseAlert: `<RaiseAlert name="RA-1">
  <DisplayName>RA-1</DisplayName>
  <BufferMessage>false</BufferMessage>
  <IgnoreUnresolvedVariables>true</IgnoreUnresolvedVariables>
  <NotificationIntervalInSec>0</NotificationIntervalInSec>
</RaiseAlert>`,
  ConcurrentRatelimit: `<ConcurrentRatelimit name="CRL-1">
  <DisplayName>CRL-1</DisplayName>
  <AllowConnections count="201" ttl="10"/>
  <Distributed>true</Distributed>
  <TargetIdentifier name="default"/>
  <StrictOnTtl>false</StrictOnTtl>
  <Synchronous>true</Synchronous>
</ConcurrentRatelimit>`,
  ResetQuota: `<ResetQuota name="RQ-1">
  <DisplayName>RQ-1</DisplayName>
  <Quota name="Quota-1">
    <Identifier name="_default">
      <Allow>100</Allow>
    </Identifier>
  </Quota>
</ResetQuota>`,
  SpikeArrest: `<SpikeArrest name="Spike-Arrest-1">
  <DisplayName>Spike-Arrest-1</DisplayName>
  <Identifier ref="client.ip"/>
  <Rate>30ps</Rate>
  <UseEffectiveCount>true</UseEffectiveCount>
</SpikeArrest>`,
  // --- proxy bundle components (schemas/endpoints) ---
  ProxyEndpoint: `<ProxyEndpoint name="default">
  <Description>Default proxy endpoint</Description>
  <PreFlow name="PreFlow">
    <Request>
      <Step><Name>Verify-API-Key-1</Name></Step>
      <Step><Name>Spike-Arrest-1</Name></Step>
    </Request>
    <Response/>
  </PreFlow>
  <Flows>
    <Flow name="getOrder">
      <Description>Get an order by id</Description>
      <Request>
        <Step><Name>OAS-1</Name></Step>
      </Request>
      <Response/>
      <Condition>(proxy.pathsuffix MatchesPath "/orders/*") and (request.verb = "GET")</Condition>
    </Flow>
  </Flows>
  <PostFlow name="PostFlow">
    <Request/>
    <Response/>
  </PostFlow>
  <HTTPProxyConnection>
    <BasePath>/v1/orders</BasePath>
  </HTTPProxyConnection>
  <RouteRule name="default">
    <TargetEndpoint>default</TargetEndpoint>
  </RouteRule>
</ProxyEndpoint>`,
  TargetEndpoint: `<TargetEndpoint name="default">
  <PreFlow name="PreFlow">
    <Request/>
    <Response/>
  </PreFlow>
  <PostFlow name="PostFlow">
    <Request/>
    <Response/>
  </PostFlow>
  <HTTPTargetConnection>
    <URL>https://example.com/api</URL>
    <!-- Apigee X: authenticate to the backend with a Google ID token -->
    <Authentication>
      <GoogleIDToken>
        <Audience>https://example.com/api</Audience>
      </GoogleIDToken>
    </Authentication>
  </HTTPTargetConnection>
</TargetEndpoint>`,
  SharedFlow: `<SharedFlow name="default">
  <Step><Name>Verify-API-Key-1</Name></Step>
  <Step><Name>Spike-Arrest-1</Name></Step>
</SharedFlow>`,
  APIProxy: `<APIProxy revision="1" name="orders-v1">
  <DisplayName>orders-v1</DisplayName>
  <Description>Orders API</Description>
  <ConfigurationVersion majorVersion="4" minorVersion="0"/>
  <Policies>
    <Policy>Verify-API-Key-1</Policy>
    <Policy>Spike-Arrest-1</Policy>
  </Policies>
  <ProxyEndpoints>
    <ProxyEndpoint>default</ProxyEndpoint>
  </ProxyEndpoints>
  <TargetEndpoints>
    <TargetEndpoint>default</TargetEndpoint>
  </TargetEndpoints>
  <Resources>
    <Resource>jsc://format.js</Resource>
  </Resources>
</APIProxy>`,
  SharedFlowBundle: `<SharedFlowBundle name="security" revision="1">
  <DisplayName>security</DisplayName>
  <Policies>
    <Policy>Verify-API-Key-1</Policy>
  </Policies>
  <SharedFlows>
    <SharedFlow>default</SharedFlow>
  </SharedFlows>
</SharedFlowBundle>`,
};

function minimalSkeleton(root: string): string {
  return `<${root} name="${root}-1">\n  <DisplayName>${root}-1</DisplayName>\n</${root}>`;
}

export async function generateExamples(): Promise<{
  written: number;
  failures: string[];
  skipped: string[];
}> {
  const manifest = loadManifest();
  const failures: string[] = []; // curated examples that don't validate -> must fix
  const skipped: string[] = []; // policies with required children and no curated example
  let written = 0;
  const all = [...manifest.policies, ...(manifest.components ?? [])];
  for (const p of all) {
    const curated = CURATED[p.rootElement];
    const body = curated ?? minimalSkeleton(p.rootElement);
    const xml = DECL + body + "\n";
    const res = await validatePolicyXml(xml, { sourceName: `${p.rootElement}.xml` });
    if (!res.ok) {
      if (curated) failures.push(`${p.rootElement}: ${res.errors.join("; ")}`);
      else skipped.push(p.rootElement);
      continue; // never write an invalid example
    }
    const folder = p.kind === "component" ? "components" : p.availability;
    const dir = path.join(EXAMPLES_DIR, folder);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${p.rootElement}.xml`), xml);
    written++;
  }
  return { written, failures, skipped };
}

export function listExampleFiles(): string[] {
  if (!fs.existsSync(EXAMPLES_DIR)) return [];
  const out: string[] = [];
  for (const folder of fs.readdirSync(EXAMPLES_DIR)) {
    const dir = path.join(EXAMPLES_DIR, folder);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir)) if (f.endsWith(".xml")) out.push(path.join(dir, f));
  }
  return out;
}

export function isPolicyEntry(x: PolicyEntry): x is PolicyEntry {
  return !!x && typeof x.name === "string";
}
