import './Function.extend.js';

var Resource=Function.extend(Promise, function () {
	var _=this(Resource);
	Resource=_[Resource];

	function Resource(name, url, readyMember) {
		if ('[object Function]'===Object.prototype.toString.call(name)) {
			_['base'].call(this, name);
			return;
		}
		let resolve;
		let reject;
		_['base'].call(this, (done, fail) => {
			resolve=done;
			reject=fail;
		})(function () {
			_(this).m_record=new Record(name, url, readyMember, resolve, reject);
		});
	}

	_['protected'].Begin=function (tagName, loadHandler, check, append, sourceUrl) {
		let $this=_(this);
		let state=$this.m_record;
		if ('undefined'===typeof document) {
			$this.Finish(new Error('External resources require a browser environment'));
			return null;
		}
		state.LoadHandler=loadHandler;
		state.ErrorHandler=$this.HandleError.bind($this);
		state.TimeoutHandler=$this.HandleTimeout.bind($this);
		if (null===state.Timeout) {
			state.Timeout=setTimeout(state.TimeoutHandler, 15e3);
		}
		if (check) {
			state.Interval=setInterval(loadHandler, 50);
			loadHandler();
		}
		if ((true===state.Finished)||(null!=state.Pending)) {
			return null;
		}
		let id=state.Name+'-loader';
		state.Element=document.getElementById(id);
		if (null!=state.Element) {
			$this.Watch();
			return state.Element;
		}
		state.Element=document.createElement(tagName);
		state.Created=true;
		state.Element.id=id;
		if ('async' in state.Element) {
			state.Element.async=true;
		}
		$this.Watch();
		state.Element.src=undefined===sourceUrl?state.Url:sourceUrl;
		if (append) {
			try {
				(document.head??document.body??document.documentElement).appendChild(state.Element);
			}
			catch (error) {
				$this.Finish(error);
			}
		}
		return state.Element;
	};

	_['protected'].Watch=function () {
		let state=_(this).m_record;
		state.Element.addEventListener('load', state.LoadHandler);
		state.Element.addEventListener('error', state.ErrorHandler);
	};

	_['protected'].GetRecord=function () {
		return _(this).m_record;
	};

	_['protected'].HandleError=function () {
		_(this).Finish(new Error('Failed to load external resource'));
	};

	_['protected'].HandleTimeout=function () {
		_(this).Finish(new Error('External resource initialization timed out'));
	};

	_['protected'].Finish=function (error, value) {
		let state=_(this).m_record;
		if (state.Finished) {
			return;
		}
		state.Finished=true;
		clearInterval(state.Interval);
		clearTimeout(state.Timeout);
		if (null!==state.ObjectUrl) {
			URL.revokeObjectURL(state.ObjectUrl);
			state.ObjectUrl=null;
		}
		if (null!=state.Element) {
			state.Element.removeEventListener('load', state.LoadHandler);
			state.Element.removeEventListener('error', state.ErrorHandler);
		}
		if (null!=error) {
			if ((true===state.Created)&&(null!=state.Element)) {
				state.Element.remove();
			}
			state.Reject(error);
		}
		else {
			state.Resolve(value);
		}
	};

	_['protected'].m_record=null;

	var Record=Function.extend(Object, function () {
		var _=this(Record);
		Record=_[Record];

		function Record(name, url, readyMember, resolve, reject) {
			_['base'].apply(this, arguments);
			this.Name=name;
			this.Url=url;
			this.ReadyMember=readyMember;
			this.Resolve=resolve;
			this.Reject=reject;
		}

		_['public'].Name=null;
		_['public'].Url=null;
		_['public'].ReadyMember=null;
		_['public'].Resolve=null;
		_['public'].Reject=null;
		_['public'].Element=null;
		_['public'].Created=false;
		_['public'].Finished=false;
		_['public'].Pending=null;
		_['public'].Resolved=null;
		_['public'].Interval=null;
		_['public'].Timeout=null;
		_['public'].LoadHandler=null;
		_['public'].ErrorHandler=null;
		_['public'].TimeoutHandler=null;
		_['public'].Source=null;
		_['public'].ObjectUrl=null;
	});

	var Module=Function.extend(Resource, function () {
		var _=this(Module);
		Module=_[Module];

		function Module(name, url, readyMember) {
			if ('[object Function]'===Object.prototype.toString.call(name)) {
				_['base'].apply(this, arguments);
				return;
			}
			_['base'].apply(this, arguments)(function () {
				let $this=_(this);
				let record=$this.GetRecord();
				if (url instanceof Blob) {
					record.Source=url;
					$this.Finish(null, null);
					return;
				}
				if (undefined===url) {
					$this.Finish(null, null);
					return;
				}
				this.Start();
			});
		}

		_['public'].GetName=function () {
			return _(this).GetRecord().Name;
		};

		_['public'].GetSource=function () {
			return _(this).GetRecord().Source;
		};

		_['public'].IsLoaded=function () {
			return true===_(this).GetRecord().Created;
		};

		_['public'].Register=function (resource) {
			let instances=_(this).m_instances;
			let index=instances.findIndex((entry) => entry.GetName()===resource.GetName());
			if (index<0) {
				instances.push(resource);
			}
			else {
				instances[index]=resource;
			}
		};

		_['public'].GetInstance=function (name) {
			return _(this).m_instances.find((entry) => entry.GetName()===name);
		};

		_['public'].AddSource=function (name, source) {
			let existing=this.GetInstance(name);
			if (undefined!==existing) {
				return existing;
			}
			let resource=new Module(name, source);
			this.Register(resource);
			return resource;
		};

		_['public'].Remove=function (name) {
			let instances=_(this).m_instances;
			let index=instances.findIndex((entry) => entry.GetName()===name);
			if (0<=index) {
				instances.splice(index, 1);
			}
		};

		_['public'].List=function () {
			return _(this).m_instances.map((entry) => entry.GetName());
		};

		_['public'].Read=async function (name) {
			let resource=this.GetInstance(name);
			if (undefined===resource) {
				throw new Error('Module source not found: '+name);
			}
			return resource.GetSource().text();
		};

		_['public'].Start=async function () {
			let $this=_(this);
			let state=$this.GetRecord();
			state.TimeoutHandler=$this.HandleTimeout.bind($this);
			state.Timeout=setTimeout(state.TimeoutHandler, 15e3);
			try {
				let response=await fetch(state.Url);
				if (false===response.ok) {
					throw new Error('Failed to fetch external module: '+state.Url+' (HTTP '+response.status+')');
				}
				state.Source=new Blob([await response.blob()], {type:'text/javascript'});
				if (true===state.Finished) {
					return;
				}
				state.ObjectUrl=URL.createObjectURL(state.Source);
				$this.Begin('script', () => $this.Check(this), true, true, state.ObjectUrl);
			}
			catch (error) {
				$this.Finish(error);
			}
		};

		_['protected'].Check=async function (resource) {
			let $this=_(this);
			let state=$this.GetRecord();
			if (state.Finished) {
				return;
			}
			let value=state.Resolved??globalThis[state.Name];
			if ((null!=value)&&('[object Function]'===Object.prototype.toString.call(value.then))) {
				if (value===state.Pending) {
					return;
				}
				state.Pending=value;
				try {
					state.Resolved=await value;
				}
				catch (error) {
					$this.Finish(error);
					return;
				}
				if (state.Pending===value) {
					state.Pending=null;
					await $this.Check(resource);
				}
				return;
			}
			if ((null!=value)&&((undefined===state.ReadyMember)||(null!=value[state.ReadyMember]))) {
				if (true===state.Created) {
					Module.Default.Register(resource);
				}
				$this.Finish(null, value);
			}
		};

		_['protected'].m_instances=null;

		Module.Default=new Module();
		_(Module.Default).m_instances=[];
	});

	var Picture=Function.extend(Resource, function () {
		var _=this(Picture);
		Picture=_[Picture];

		function Picture(name) {
			if ('[object Function]'===Object.prototype.toString.call(name)) {
				_['base'].apply(this, arguments);
				return;
			}
			_['base'].apply(this, arguments)(function () {
				this.Start();
			});
		}

		_['public'].Start=function () {
			let $this=_(this);
			let loadHandler=$this.Complete.bind($this);
			let element=$this.Begin('img', loadHandler, false, false);
			if ((null!=element)&&(true===element.complete)) {
				loadHandler();
			}
		};

		_['protected'].Complete=async function () {
			let $this=_(this);
			let state=$this.GetRecord();
			if (state.Finished) {
				return;
			}
			try {
				if (undefined!==state.Element.decode) {
					await state.Element.decode();
				}
				if (0===state.Element.naturalWidth) {
					throw new Error('Failed to decode external picture');
				}
			}
			catch (error) {
				$this.Finish(error);
				return;
			}
			$this.Finish(null, state.Element);
		};

	});

	Resource.Module=Module;
	Resource.Picture=Picture;
});

export { Resource };
